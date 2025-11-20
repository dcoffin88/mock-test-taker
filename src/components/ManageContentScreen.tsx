import React, { useState, useEffect, useCallback } from 'react';
import { Course, Chapter, Question, NewQuestion, FeedbackMode } from '../../shared/types.js';
import { useDatabase, DB_NAME, processAndSaveImportedDb, getAllImagesAsDataURL, importImages } from '../hooks/useDatabase';
import { AddIcon, DeleteIcon, EditIcon, UploadIcon, FileIcon, InfoIcon, ExportIcon, ImportIcon, DownloadIcon, SaveIcon } from './Icons';
import QuestionForm from './QuestionForm';
import StartTestModal from './StartTestModal';
import CSVInstructionsModal from './CSVInstructionsModal';
import { getImage, blobToDataURL } from '../hooks/useDatabase';

interface ManageContentScreenProps {
  db: ReturnType<typeof useDatabase>;
  onStartTest: (questions: Question[], feedbackMode: FeedbackMode) => void;
}

const ManageContentScreen: React.FC<ManageContentScreenProps> = ({ db, onStartTest }) => {
  if (!db) {
    return (
        <div className="w-full text-center p-8 bg-theme-surface rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold text-theme-primary-text">Initializing Data...</h2>
            <p className="text-theme-secondary-text mt-2">This may take a moment for first-time migrations.</p>
        </div>
    );
  }
  
  const [courses, setCourses] = useState<Course[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>([]);
  const [newCourseName, setNewCourseName] = useState('');
  const [newChapterName, setNewChapterName] = useState('');
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [isTestConfigModalVisible, setIsTestConfigModalVisible] = useState(false);
  const [isCsvHelpVisible, setIsCsvHelpVisible] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const refreshCourses = useCallback(() => {
    setCourses(db.getCourses());
  }, [db]);
  
  const refreshQuestions = useCallback(async (chapterIds: number[]) => {
    const fetchedQuestions = chapterIds.flatMap(id => db.getQuestionsForChapter(id));
    const questionsWithUrls = await Promise.all(
        fetchedQuestions.map(async (q) => {
            if (q.imageId) {
                try {
                    const blob = await getImage(q.imageId);
                    if (blob) {
                        q.imageUrl = await blobToDataURL(blob);
                    }
                } catch (e) {
                    console.error(`Failed to load image for question ${q.id}`, e);
                    q.imageUrl = undefined;
                }
            }
            return q;
        })
    );
    setQuestions(questionsWithUrls);
  }, [db]);

  useEffect(() => {
    refreshCourses();
  }, [refreshCourses]);

  useEffect(() => {
    if (selectedCourseId) {
      setChapters(db.getChapters(selectedCourseId));
    } else {
      setChapters([]);
    }
    setQuestions([]);
    setSelectedChapterIds([]);
  }, [selectedCourseId, db]);

  useEffect(() => {
    if (selectedChapterIds.length > 0) {
      refreshQuestions(selectedChapterIds);
    } else {
      setQuestions([]);
    }
  }, [selectedChapterIds, refreshQuestions]);
  
  const handleChapterSelect = (chapterId: number) => {
    setSelectedChapterIds(prev => 
      prev.includes(chapterId)
        ? prev.filter(id => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const handleAddCourse = () => {
    if (newCourseName.trim()) {
      db.addCourse(newCourseName.trim());
      setNewCourseName('');
      refreshCourses();
    }
  };
  
  const handleDeleteCourse = (id: number) => {
    if(window.confirm('Are you sure you want to delete this course and all its content?')) {
        db.deleteCourse(id);
        refreshCourses();
        setSelectedCourseId(null);
    }
  };

  const handleAddChapter = () => {
    if (newChapterName.trim() && selectedCourseId) {
      db.addChapter(selectedCourseId, newChapterName.trim());
      setNewChapterName('');
      setChapters(db.getChapters(selectedCourseId));
    }
  };
  
  const handleDeleteChapter = (id: number) => {
    if(window.confirm('Are you sure you want to delete this chapter and all its questions?')) {
        db.deleteChapter(id);
        if(selectedCourseId) setChapters(db.getChapters(selectedCourseId));
        setSelectedChapterIds(ids => ids.filter(chapterId => chapterId !== id));
    }
  };

  const handleQuestionSave = async (question: Question | NewQuestion) => {
    if ('id' in question) {
        await db.updateQuestion(question as Question);
    } else if (selectedChapterIds.length === 1) {
        await db.addQuestion(selectedChapterIds[0], question as NewQuestion);
    }
    setShowQuestionForm(false);
    setEditingQuestion(null);
    if(selectedChapterIds.length > 0) await refreshQuestions(selectedChapterIds);
  }
  
  const handleDeleteQuestion = async (id: number) => {
    if(window.confirm('Are you sure you want to delete this question?')) {
        await db.deleteQuestion(id);
        if(selectedChapterIds.length > 0) await refreshQuestions(selectedChapterIds);
    }
  };

  const handleConfirmStartTest = ({ feedbackMode, shuffle }: { feedbackMode: FeedbackMode; shuffle: boolean }) => {
    let questionsToStart = [...questions];
    if (shuffle) {
      for (let i = questionsToStart.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questionsToStart[i], questionsToStart[j]] = [questionsToStart[j], questionsToStart[i]];
      }
    }
    onStartTest(questionsToStart, feedbackMode);
    setIsTestConfigModalVisible(false);
  };

  const parseCSV = (csvText: string): NewQuestion[] => {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;
    const text = csvText.trim().replace(/\r\n/g, '\n') + '\n';

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotes) {
            if (char === '"') {
                if (i + 1 < text.length && text[i + 1] === '"') {
                    currentField += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                currentField += char;
            }
        } else {
            if (char === '"') {
                if (currentField.trim().length === 0) {
                   inQuotes = true;
                   currentField = '';
                } else {
                   currentField += char;
                }
            } else if (char === ',') {
                currentRow.push(currentField);
                currentField = '';
            } else if (char === '\n') {
                currentRow.push(currentField);
                if (currentRow.some(field => field.trim() !== '')) {
                    rows.push(currentRow);
                }
                currentRow = [];
                currentField = '';
            } else {
                currentField += char;
            }
        }
    }
    
    return rows.map((columns, index) => {
        const cleanedColumns = columns.map(c => c.trim());
        
        if (cleanedColumns.length < 4) throw new Error(`Line ${index + 1} is malformed. Each line must have a question, an explanation, at least one option, and an answer.`);
        
        const questionText = cleanedColumns[0];
        const explanation = cleanedColumns[1];
        const allOptionsTexts = cleanedColumns.slice(2, -1).filter(opt => opt !== '');
        const correctAnswerIdentifier = cleanedColumns[cleanedColumns.length - 1];
        
        if (!questionText || allOptionsTexts.length === 0 || !correctAnswerIdentifier) throw new Error(`Line ${index + 1} has invalid data. Check for empty question, options, or answer.`);
        
        let correctAnswerText: string;
        const letterOptions = Array.from({ length: 26 }, (_, i) => String.fromCharCode('A'.charCodeAt(0) + i));
        const answerIndex = letterOptions.indexOf(correctAnswerIdentifier.toUpperCase());
        
        if (answerIndex !== -1) {
            if (answerIndex < allOptionsTexts.length) { 
                correctAnswerText = allOptionsTexts[answerIndex]; 
            } else { 
                throw new Error(`On line ${index + 1}, answer letter "${correctAnswerIdentifier}" is out of bounds for the available options.`); 
            }
        } else {
            correctAnswerText = correctAnswerIdentifier; 
        }

        if (!allOptionsTexts.includes(correctAnswerText)) throw new Error(`On line ${index + 1}, the provided answer "${correctAnswerIdentifier}" does not match any of the available options.`);

        const options = allOptionsTexts.map(text => ({ text, isCorrect: text === correctAnswerText }));
        return { questionText, imageUrl: undefined, explanation: explanation || undefined, options };
    });
};

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (selectedChapterIds.length !== 1) {
        setCsvError("Please select a single chapter to import questions into.");
        return;
    }
    const chapterId = selectedChapterIds[0];
    const file = e.target.files?.[0];
    if (file) {
        setCsvError(null);
        setCsvFileName(null);
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                if(selectedChapterIds.length !== 1) throw new Error("Chapter selection changed during file read.");
                const text = event.target?.result as string;
                const newQuestions = parseCSV(text);
                db.addQuestionsBulk(chapterId, newQuestions);
                await refreshQuestions(selectedChapterIds);
                setCsvFileName(file.name);
            } catch (err: any) {
                setCsvError(err.message);
                setCsvFileName(null);
            }
        };
        reader.onerror = () => setCsvError("Failed to read file.");
        reader.readAsText(file);
        e.target.value = '';
    }
  };

  const handleExportDatabase = async () => {
    const dbDataString = localStorage.getItem(DB_NAME);
    if (!dbDataString) {
      alert("No data found to export.");
      return;
    }
    try {
      const images = await getAllImagesAsDataURL();
      const backupData = {
        database: JSON.parse(dbDataString),
        images: images,
      };

      const jsonString = JSON.stringify(backupData);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mock-test-taker-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export data", error);
      alert("An error occurred during export.");
    }
  };

  const handleImportDatabase = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("Are you sure you want to import this data? This will overwrite all your current data.")) {
        e.target.value = '';
        return;
    }
    
    setImportError(null);

    const readerAsText = new FileReader();
    readerAsText.onload = async (event) => {
        try {
            const text = event.target?.result as string;
            const data = JSON.parse(text);

            if (data.database && Array.isArray(data.images)) {
                await importImages(data.images);
                localStorage.setItem(DB_NAME, JSON.stringify(data.database));
                alert("Import successful! The application will now reload.");
                window.location.reload();
            } else {
                throw new Error("Invalid JSON backup file format.");
            }
        } catch (jsonError) {
            const readerAsBuffer = new FileReader();
            readerAsBuffer.onload = async (bufferEvent) => {
                try {
                    const arrayBuffer = bufferEvent.target?.result as ArrayBuffer;
                    if (!arrayBuffer) throw new Error("File could not be read as binary.");
                    const uint8Array = new Uint8Array(arrayBuffer);
                    await processAndSaveImportedDb(uint8Array);
                    await importImages([]);
                    alert("Legacy data imported successfully! The application will now reload.");
                    window.location.reload();
                } catch (dbError: any) {
                    setImportError(`Import failed: ${dbError.message}`);
                }
            };
            readerAsBuffer.onerror = () => setImportError("Failed to read file as binary for legacy import.");
            readerAsBuffer.readAsArrayBuffer(file);
        }
    };
    readerAsText.onerror = () => setImportError("Failed to read the selected file.");
    readerAsText.readAsText(file);
    
    e.target.value = '';
  };
  
  const handleExportChapter = (chapter: Chapter) => {
    const questionsToExport = db.getQuestionsForChapter(chapter.id);
    if (questionsToExport.length === 0) {
        alert("This chapter has no questions to export.");
        return;
    }

    const escapeCSVField = (field: string | null | undefined): string => {
        if (field === null || field === undefined) return '';
        const str = String(field);
        if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const generateChapterCSV = (questions: Question[]): string => {
        return questions.map(q => {
            const questionText = escapeCSVField(q.questionText);
            const explanation = escapeCSVField(q.explanation);
            const optionTexts = q.options.map(opt => escapeCSVField(opt.text));
            const correctAnswer = q.options.find(opt => opt.isCorrect)?.text;
            const correctAnswerText = escapeCSVField(correctAnswer);
            return [questionText, explanation, ...optionTexts, correctAnswerText].join(',');
        }).join('\n');
    };

    const csvContent = generateChapterCSV(questionsToExport);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fileName = `${chapter.name.replace(/[^a-z0-9_.-]/gi, '_')}.csv`;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveChanges = () => {
    if (!db) return;
    setSaveStatus('saving');
    try {
        db.saveDatabaseToLocalStorage();
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
        console.error("Failed to save data:", error);
        alert("Failed to save changes. Check the console for more details.");
        setSaveStatus('idle');
    }
  };

  const isSingleChapterSelected = selectedChapterIds.length === 1;
  const questionsHeader = selectedChapterIds.length > 0
    ? `Questions (${questions.length} from ${selectedChapterIds.length} chapter${selectedChapterIds.length > 1 ? 's' : ''})`
    : 'Questions';

  return (
    <>
    <div className="bg-theme-surface p-6 rounded-lg shadow-2xl border border-theme-border w-full flex flex-col md:flex-row gap-4 min-h-[60vh]">
      {/* Courses Column */}
      <div className="flex-1 min-w-0 border-r border-theme-border pr-4">
        <h2 className="text-xl font-bold text-theme-primary-text mb-4">Courses</h2>
        <ul className="space-y-2 overflow-y-auto max-h-[45vh]">
          {courses.map(course => (
            <li key={course.id} onClick={() => setSelectedCourseId(course.id)} 
              className={`p-2 rounded-md cursor-pointer flex justify-between items-center transition-colors ${selectedCourseId === course.id ? 'bg-accent text-white' : 'hover:bg-theme-hover'}`}>
              <span className="truncate pr-2">{course.name}</span>
              <button onClick={(e) => {e.stopPropagation(); handleDeleteCourse(course.id)}} className="p-1 rounded-full hover:bg-red-500/50 opacity-70 hover:opacity-100" title="Delete course"><DeleteIcon /></button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
            <input type="text" value={newCourseName} onChange={e => setNewCourseName(e.target.value)} placeholder="New course name..." 
                className="flex-grow p-2 bg-theme-surface-2 border border-theme-border rounded-md text-sm focus:ring-accent focus:border-accent"/>
            <button onClick={handleAddCourse} className="p-2 bg-secondary text-white rounded-md hover:bg-accent"><AddIcon/></button>
        </div>
        <div className="mt-6 pt-4 border-t border-theme-border">
          <h3 className="text-sm font-semibold text-theme-secondary-text mb-2">Data Management</h3>
          <div className="space-y-2">
              <button 
                onClick={handleSaveChanges} 
                disabled={saveStatus !== 'idle'}
                className={`w-full flex items-center justify-center p-2 text-sm rounded-md border transition-colors gap-2 ${saveStatus === 'saved' ? 'bg-success text-white border-transparent' : 'bg-accent text-white hover:bg-secondary border-transparent disabled:opacity-70'}`}>
                <SaveIcon/> {saveStatus === 'saved' ? 'Saved!' : 'Save Changes'}
              </button>
              <button 
                  onClick={handleExportDatabase} 
                  className="w-full flex items-center justify-center p-2 text-sm bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover border border-theme-border transition-colors gap-2">
                  <ExportIcon/> Export Data
              </button>
              <label htmlFor="db-import" className="w-full flex items-center justify-center p-2 text-sm bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover border border-theme-border transition-colors cursor-pointer gap-2">
                  <ImportIcon/> Import Data
              </label>
              <input id="db-import" type="file" className="hidden" accept=".json,.db" onChange={handleImportDatabase}/>
          </div>
          {importError && <p className="mt-2 text-xs text-red-500">{importError}</p>}
        </div>
      </div>

      {/* Chapters Column */}
      <div className={`flex-1 min-w-0 border-r border-theme-border pr-4 ${!selectedCourseId ? 'opacity-50' : ''}`}>
        <h2 className="text-xl font-bold text-theme-primary-text mb-2">Chapters</h2>
        <p className="text-xs text-theme-secondary-text mb-2">Select one or more chapters to begin.</p>
        {selectedCourseId && <>
          <ul className="space-y-2 overflow-y-auto max-h-[45vh]">
            {chapters.map(chapter => (
              <li key={chapter.id} onClick={() => handleChapterSelect(chapter.id)} 
                className={`p-2 rounded-md cursor-pointer flex justify-between items-center transition-colors ${selectedChapterIds.includes(chapter.id) ? 'bg-accent text-white' : 'hover:bg-theme-hover'}`}>
                <span className="truncate pr-2">{chapter.name}</span>
                <div className="flex items-center flex-shrink-0">
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleExportChapter(chapter); }} 
                        className="p-1 rounded-full hover:bg-green-500/50 opacity-70 hover:opacity-100"
                        title="Export chapter to CSV"
                    >
                        <DownloadIcon />
                    </button>
                    <button onClick={(e) => {e.stopPropagation(); handleDeleteChapter(chapter.id)}} className="p-1 rounded-full hover:bg-red-500/50 opacity-70 hover:opacity-100" title="Delete chapter"><DeleteIcon /></button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <input type="text" value={newChapterName} onChange={e => setNewChapterName(e.target.value)} placeholder="New chapter name..."
                className="flex-grow p-2 bg-theme-surface-2 border border-theme-border rounded-md text-sm focus:ring-accent focus:border-accent"/>
            <button onClick={handleAddChapter} className="p-2 bg-secondary text-white rounded-md hover:bg-accent"><AddIcon/></button>
          </div>
        </>}
      </div>

      {/* Questions Column */}
      <div className={`flex-1 min-w-0 ${selectedChapterIds.length === 0 ? 'opacity-50' : ''}`}>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-theme-primary-text truncate pr-2" title={questionsHeader}>{questionsHeader}</h2>
            {selectedChapterIds.length > 0 && questions.length > 0 && <button onClick={() => setIsTestConfigModalVisible(true)} className="px-4 py-2 text-sm bg-success text-white font-semibold rounded-md hover:bg-green-500 flex-shrink-0">Start Test</button>}
        </div>
        {selectedChapterIds.length > 0 ? (
          <>
            <div className="space-y-2 overflow-y-auto max-h-[45vh]">
              {questions.map(q => (
                <div key={q.id} className="p-2 rounded-md bg-theme-surface-2 flex justify-between items-center">
                  <p className="truncate flex-1 text-sm">{q.questionText}</p>
                  <div className="flex gap-2 ml-2">
                    <button onClick={() => {setEditingQuestion(q); setShowQuestionForm(true);}} className="p-1 rounded-full hover:bg-accent/50"><EditIcon /></button>
                    <button onClick={() => handleDeleteQuestion(q.id)} className="p-1 rounded-full hover:bg-red-500/50"><DeleteIcon /></button>
                  </div>
                </div>
              ))}
            </div>
            <button 
              onClick={() => {setEditingQuestion(null); setShowQuestionForm(true);}} 
              disabled={!isSingleChapterSelected}
              className="w-full mt-4 p-2 bg-secondary text-white rounded-md hover:bg-accent flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              title={!isSingleChapterSelected ? 'Please select a single chapter to add a question' : 'Add Question Manually'}
            >
              <AddIcon/> Add Question Manually
            </button>
            <div className="mt-4 border-t border-theme-border pt-4">
              <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-theme-primary-text">Bulk Import</h3>
                  <button 
                    onClick={() => setIsCsvHelpVisible(true)} 
                    className="text-theme-secondary-text hover:text-accent p-1 rounded-full"
                    aria-label="CSV format instructions"
                    title="CSV format instructions"
                  >
                    <InfoIcon />
                  </button>
              </div>
              <label htmlFor="csv-upload" className={`w-full p-3 border-2 border-dashed rounded-lg flex items-center justify-center text-sm text-theme-secondary-text ${!isSingleChapterSelected ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-accent hover:bg-theme-hover'}`}>
                  <UploadIcon/> <span className="ml-2">Import from CSV...</span>
              </label>
              <input id="csv-upload" type="file" className="hidden" accept=".csv" onChange={handleFileChange} disabled={!isSingleChapterSelected} />
              {csvFileName && <p className="mt-2 text-sm text-green-500 flex items-center"><FileIcon/><span className="ml-1">{csvFileName}</span></p>}
              {csvError && <p className="mt-2 text-sm text-red-500">{csvError}</p>}
              <p className="text-xs text-theme-secondary-text mt-2">
                {!isSingleChapterSelected ? 'Please select a single chapter to import from CSV.' : 'Note: Images must be added manually after import.'}
              </p>
            </div>
          </>
        ) : (
            <div className="flex items-center justify-center h-full text-theme-secondary-text">
                <p>Select a chapter to see its questions.</p>
            </div>
        )}
      </div>
    </div>
    {showQuestionForm && 
        <QuestionForm 
            question={editingQuestion} 
            onSave={handleQuestionSave} 
            onClose={() => {setShowQuestionForm(false); setEditingQuestion(null);}} 
        />
    }
    {isTestConfigModalVisible && 
      <StartTestModal
          questionCount={questions.length}
          onClose={() => setIsTestConfigModalVisible(false)}
          onStart={handleConfirmStartTest}
      />
    }
    {isCsvHelpVisible && 
      <CSVInstructionsModal onClose={() => setIsCsvHelpVisible(false)} />
    }
    </>
  );
};

export default ManageContentScreen;