import { useState, useEffect, useRef } from 'react';
import { Course, Chapter, Question, NewQuestion } from '../../shared/types.js';

declare const initSqlJs: any;

export const DB_NAME = 'mock-test-taker.db';

const IMAGE_DB_NAME = 'mock-test-image-store';
const IMAGE_STORE_NAME = 'images';
const IMAGE_DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

const openImageDB = (): Promise<IDBDatabase> => {
    if (dbPromise) {
        return dbPromise;
    }
    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(IMAGE_DB_NAME, IMAGE_DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
                db.createObjectStore(IMAGE_STORE_NAME, { keyPath: 'id' });
            }
        };
    });
    return dbPromise;
};

const dataURLToBlob = (dataUrl: string): Blob => {
    const arr = dataUrl.split(',');
    if (arr.length < 2) throw new Error('Invalid data URL');
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) throw new Error('Could not parse MIME type');
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) { u8arr[n] = bstr.charCodeAt(n); }
    return new Blob([u8arr], { type: mime });
};

export const blobToDataURL = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const addImage = async (dataUrl: string): Promise<string> => {
    const db = await openImageDB();
    const blob = dataURLToBlob(dataUrl);
    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(IMAGE_STORE_NAME);
        store.add({ id, blob });
        transaction.oncomplete = () => resolve(id);
        transaction.onerror = () => reject(transaction.error);
    });
};

export const getImage = async (id: string): Promise<Blob | undefined> => {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readonly');
        const store = transaction.objectStore(IMAGE_STORE_NAME);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result ? request.result.blob : undefined);
        request.onerror = () => reject(request.error);
    });
};

const deleteImage = async (id: string): Promise<void> => {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(IMAGE_STORE_NAME);
        store.delete(id);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const getAllImagesAsDataURL = async (): Promise<{ id: string; dataUrl: string }[]> => {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readonly');
        const store = transaction.objectStore(IMAGE_STORE_NAME);
        const request = store.getAll();
        request.onsuccess = async () => {
            const results = request.result; // array of {id, blob}
            if (!results) {
                resolve([]);
                return;
            }
            const imagesWithDataUrls = await Promise.all(
                results.map(async (item: {id: string; blob: Blob}) => ({
                    id: item.id,
                    dataUrl: await blobToDataURL(item.blob)
                }))
            );
            resolve(imagesWithDataUrls);
        };
        request.onerror = () => reject(request.error);
    });
};

export const importImages = async (images: {id: string, dataUrl: string}[]) => {
    const db = await openImageDB();
    // Clear first
    await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(IMAGE_STORE_NAME);
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });

    if (!images || images.length === 0) {
        return;
    }

    // Then add all from backup using a single transaction
    return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(IMAGE_STORE_NAME, 'readwrite');
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);

        const store = transaction.objectStore(IMAGE_STORE_NAME);
        for (const image of images) {
            const blob = dataURLToBlob(image.dataUrl);
            store.put({ id: image.id, blob });
        }
    });
};


const toBase64 = (arr: Uint8Array) => btoa(arr.reduce((data, byte) => data + String.fromCharCode(byte), ''));

const migrateDbInstance = async (db: any): Promise<boolean> => {
    let migrationOccurred = false;

    const pragmaResImages = db.exec("PRAGMA table_info(questions);");
    if (pragmaResImages.length > 0 && pragmaResImages[0].values) {
        const columns = pragmaResImages[0].values.map((row: any) => row[1]);
        if (columns.includes('image_data')) {
            console.log("Starting image migration to IndexedDB...");
            migrationOccurred = true;

            db.exec(`
                CREATE TABLE questions_new (
                    id INTEGER PRIMARY KEY,
                    chapter_id INTEGER,
                    question_text TEXT NOT NULL,
                    image_id TEXT,
                    explanation TEXT,
                    FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
                );
            `);
        
            const res = db.exec("SELECT id, chapter_id, question_text, image_data, image_mime_type, explanation FROM questions");
            if (res[0]) {
                for (const row of res[0].values) {
                    const [id, chapterId, questionText, imageData, imageMimeType, explanation] = row;
                    let imageId = null;
                    if (imageData && imageMimeType) {
                        const base64 = toBase64(imageData as Uint8Array);
                        const dataUrl = `data:${imageMimeType};base64,${base64}`;
                        imageId = await addImage(dataUrl);
                    }
                    db.exec(
                        "INSERT INTO questions_new (id, chapter_id, question_text, image_id, explanation) VALUES (?, ?, ?, ?, ?)",
                        [id, chapterId, questionText, imageId, explanation]
                    );
                }
            }
            
            db.exec("DROP TABLE questions;");
            db.exec("ALTER TABLE questions_new RENAME TO questions;");
            db.exec("VACUUM;");
            console.log("Image migration completed successfully.");
        }
    }

    const pragmaResExplanation = db.exec("PRAGMA table_info(questions);");
    if (pragmaResExplanation.length > 0 && pragmaResExplanation[0].values) {
        const columns = pragmaResExplanation[0].values.map((row: any) => row[1]);
        if (!columns.includes('explanation')) {
            console.log("Adding 'explanation' column to questions table...");
            db.exec("ALTER TABLE questions ADD COLUMN explanation TEXT;");
            migrationOccurred = true;
        }
    }

    return migrationOccurred;
};

export const processAndSaveImportedDb = async (dbData: Uint8Array) => {
    const SQL = await initSqlJs({ locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/${file}` });
    const tempDb = new SQL.Database(dbData);
    
    await migrateDbInstance(tempDb);

    const finalDbData = tempDb.export();
    localStorage.setItem(DB_NAME, JSON.stringify(Array.from(finalDbData)));
};

export const useDatabase = () => {
    const dbRef = useRef<any | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isMigrating, setIsMigrating] = useState(false);

    const saveDatabaseToLocalStorage = () => {
        if (!dbRef.current) {
            console.error("Database not ready for saving.");
            return;
        }
        const data = dbRef.current.export();
        try {
            localStorage.setItem(DB_NAME, JSON.stringify(Array.from(data)));
        } catch (e: any) {
            if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
                console.error("LocalStorage quota exceeded.", e);
                alert("Error: Ran out of local storage space. Your changes could not be saved. Please export your data to create a backup, and consider deleting content to free up space.");
            } else {
                console.error("Failed to save data to localStorage.", e);
            }
        }
    };

    const executeAndExport = async (query: string, params: any[] = []) => {
        if (!dbRef.current) throw new Error("Data not initialized.");
        dbRef.current.exec(query, params);
        saveDatabaseToLocalStorage();
    };
    
    const initializeDB = async () => {
        try {
            const SQL = await initSqlJs({ locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/${file}` });
            const storedDb = localStorage.getItem(DB_NAME);
            if (storedDb) {
                const dbData = new Uint8Array(JSON.parse(storedDb));
                dbRef.current = new SQL.Database(dbData);
            } else {
                dbRef.current = new SQL.Database();
                const schema = `
                    CREATE TABLE courses (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
                    CREATE TABLE chapters (id INTEGER PRIMARY KEY, course_id INTEGER, name TEXT NOT NULL, FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE);
                    CREATE TABLE questions (id INTEGER PRIMARY KEY, chapter_id INTEGER, question_text TEXT NOT NULL, image_id TEXT, explanation TEXT, FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE CASCADE);
                    CREATE TABLE options (id INTEGER PRIMARY KEY, question_id INTEGER, text TEXT NOT NULL, is_correct INTEGER NOT NULL, FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE);
                `;
                dbRef.current.exec(schema);
                saveDatabaseToLocalStorage();
            }

            setIsMigrating(true);
            const migrationOccurred = await migrateDbInstance(dbRef.current);
            if (migrationOccurred) {
                saveDatabaseToLocalStorage();
            }
            setIsMigrating(false);

            setIsReady(true);
        } catch (error) {
            console.error("Failed to initialize data", error);
        }
    };

    useEffect(() => {
        initializeDB();
    }, []);

    if (!isReady || !dbRef.current || isMigrating) {
        return null;
    }

    const db = dbRef.current;
    
    const getCourses = (): Course[] => {
        const res = db.exec("SELECT * FROM courses ORDER BY name");
        if (!res[0]) return [];
        const courses: Course[] = res[0].values.map((row: any) => ({ id: row[0], name: row[1] }));
        courses.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
        return courses;
    };

    const addCourse = (name: string) => {
        executeAndExport("INSERT INTO courses (name) VALUES (?)", [name]);
    };

    const deleteCourse = (id: number) => {
        executeAndExport("DELETE FROM courses WHERE id = ?", [id]);
    };
    
    const getChapters = (courseId: number): Chapter[] => {
        const res = db.exec("SELECT * FROM chapters WHERE course_id = ? ORDER BY name", [courseId]);
        if (!res[0]) return [];
        const chapters: Chapter[] = res[0].values.map((row: any) => ({ id: row[0], courseId: row[1], name: row[2] }));
        chapters.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
        return chapters;
    };

    const addChapter = (courseId: number, name: string) => {
        executeAndExport("INSERT INTO chapters (course_id, name) VALUES (?, ?)", [courseId, name]);
    };
    
    const deleteChapter = (id: number) => {
        executeAndExport("DELETE FROM chapters WHERE id = ?", [id]);
    };

    const getQuestionsForChapter = (chapterId: number): Question[] => {
        const qRes = db.exec("SELECT id, chapter_id, question_text, image_id, explanation FROM questions WHERE chapter_id = ? ORDER BY id", [chapterId]);
        if (!qRes[0]) return [];
        const questions: Question[] = qRes[0].values.map((row: any) => ({
                id: row[0],
                chapterId: row[1],
                questionText: row[2],
                imageId: row[3],
                explanation: row[4],
                options: [],
            }));
        
        questions.forEach((q: Question) => {
            const oRes = db.exec("SELECT * FROM options WHERE question_id = ?", [q.id]);
            if (oRes[0]) {
                q.options = oRes[0].values.map((row: any) => ({
                    id: row[0],
                    questionId: row[1],
                    text: row[2],
                    isCorrect: row[3] === 1,
                }));
            }
        });
        return questions;
    };
    
    const addQuestion = async (chapterId: number, question: NewQuestion) => {
        let imageId: string | null = null;
        if (question.imageUrl) {
            imageId = await addImage(question.imageUrl);
        }
        db.exec("BEGIN TRANSACTION;");
        try {
            const questionRes = db.exec("INSERT INTO questions (chapter_id, question_text, image_id, explanation) VALUES (?, ?, ?, ?) RETURNING id", [chapterId, question.questionText, imageId, question.explanation ?? null]);
            const questionId = questionRes[0].values[0][0];
            
            question.options.forEach(opt => {
                db.exec("INSERT INTO options (question_id, text, is_correct) VALUES (?, ?, ?)", [questionId, opt.text, opt.isCorrect ? 1 : 0]);
            });
            db.exec("COMMIT;");
            saveDatabaseToLocalStorage();
        } catch(e) {
            db.exec("ROLLBACK;");
            if (imageId) await deleteImage(imageId);
            throw e;
        }
    };

    const addQuestionsBulk = (chapterId: number, questions: NewQuestion[]) => {
        if (questions.length === 0) return;
        db.exec("BEGIN TRANSACTION;");
        try {
            questions.forEach(question => {
                const questionRes = db.exec("INSERT INTO questions (chapter_id, question_text, image_id, explanation) VALUES (?, ?, ?, ?) RETURNING id", [chapterId, question.questionText, null, question.explanation ?? null]);
                const questionId = questionRes[0].values[0][0];
                
                question.options.forEach(opt => {
                    db.exec("INSERT INTO options (question_id, text, is_correct) VALUES (?, ?, ?)", [questionId, opt.text, opt.isCorrect ? 1 : 0]);
                });
            });
            db.exec("COMMIT;");
            saveDatabaseToLocalStorage();
        } catch(e) {
            db.exec("ROLLBACK;");
            console.error("Bulk question add failed, rolling back transaction.", e);
            throw e;
        }
    };
    
    const updateQuestion = async (question: Question) => {
        const oldQRes = db.exec("SELECT image_id FROM questions WHERE id = ?", [question.id]);
        const oldImageId = oldQRes[0]?.values[0]?.[0] as string | null;
        let newImageId = oldImageId;

        if (question.imageUrl !== undefined && question.imageUrl !== question.imageId) {
            if (oldImageId) {
                await deleteImage(oldImageId);
                newImageId = null;
            }
            if (question.imageUrl) {
                newImageId = await addImage(question.imageUrl);
            }
        }

        db.exec("BEGIN TRANSACTION;");
        try {
            db.exec("UPDATE questions SET question_text = ?, image_id = ?, explanation = ? WHERE id = ?", [question.questionText, newImageId, question.explanation ?? null, question.id]);
            db.exec("DELETE FROM options WHERE question_id = ?", [question.id]);
            question.options.forEach(opt => {
                db.exec("INSERT INTO options (question_id, text, is_correct) VALUES (?, ?, ?)", [question.id, opt.text, opt.isCorrect ? 1 : 0]);
            });
            db.exec("COMMIT;");
            saveDatabaseToLocalStorage();
        } catch(e) {
            db.exec("ROLLBACK;");
            if (newImageId && newImageId !== oldImageId) {
                await deleteImage(newImageId);
            }
            throw e;
        }
    };
    
    const deleteQuestion = async (id: number) => {
        const res = db.exec("SELECT image_id FROM questions WHERE id = ?", [id]);
        const imageId = res[0]?.values[0]?.[0] as string | null;
        if (imageId) {
            await deleteImage(imageId);
        }
        executeAndExport("DELETE FROM questions WHERE id = ?", [id]);
    };

    return {
        isReady,
        getCourses,
        addCourse,
        deleteCourse,
        getChapters,
        addChapter,
        deleteChapter,
        getQuestionsForChapter,
        addQuestion,
        addQuestionsBulk,
        updateQuestion,
        deleteQuestion,
        saveDatabaseToLocalStorage,
    };
};
