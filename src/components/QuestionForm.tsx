import React, { useState, useEffect } from 'react';
import { Question, NewQuestion, Option } from '../../shared/types.js';
import { AddIcon, DeleteIcon, XIcon, UploadIcon, InfoIcon } from './Icons';
import MarkdownHelpModal from './MarkdownHelpModal.js';

interface QuestionFormProps {
    question: Question | null;
    onSave: (question: Question | NewQuestion) => Promise<void>;
    onClose: () => void;
}

const QuestionForm: React.FC<QuestionFormProps> = ({ question, onSave, onClose }) => {
    const [questionText, setQuestionText] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [explanation, setExplanation] = useState('');
    const [options, setOptions] = useState<Omit<Option, 'id' | 'questionId'>[]>([
        { text: '', isCorrect: true },
        { text: '', isCorrect: false }
    ]);
    const [isMarkdownHelpVisible, setIsMarkdownHelpVisible] = useState(false);

    useEffect(() => {
        if (question) {
            setQuestionText(question.questionText);
            setImageUrl(question.imageUrl || '');
            setExplanation(question.explanation || '');
            setOptions(question.options.map(({ text, isCorrect }) => ({ text, isCorrect })));
        } else {
            setQuestionText('');
            setImageUrl('');
            setExplanation('');
            setOptions([ { text: '', isCorrect: true }, { text: '', isCorrect: false } ]);
        }
    }, [question]);

    const handleOptionChange = (index: number, text: string) => {
        const newOptions = [...options];
        newOptions[index].text = text;
        setOptions(newOptions);
    };

    const handleCorrectChange = (index: number) => {
        setOptions(options.map((opt, i) => ({ ...opt, isCorrect: i === index })));
    };

    const addOption = () => {
        setOptions([...options, { text: '', isCorrect: false }]);
    };

    const removeOption = (index: number) => {
        const newOptions = options.filter((_, i) => i !== index);
        if (!newOptions.some(opt => opt.isCorrect) && newOptions.length > 0) {
            newOptions[0].isCorrect = true;
        }
        setOptions(newOptions);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                alert("File is too large. Please select an image smaller than 2MB.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalQuestion: Question | NewQuestion = {
            ...(question || {}),
            questionText,
            imageUrl: imageUrl || undefined,
            explanation: explanation.trim() || undefined,
            options,
        };
        await onSave(finalQuestion);
    };

    return (
        <>
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
                <div className="bg-theme-surface rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 border border-theme-border" onClick={e => e.stopPropagation()}>
                    <form onSubmit={handleSubmit}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-theme-primary-text">{question ? 'Edit Question' : 'Add New Question'}</h2>
                            <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-theme-hover"><XIcon/></button>
                        </div>

                        <div className="mb-4">
                            <div className="flex items-center justify-between mb-1">
                                <label htmlFor="questionText" className="block text-sm font-medium text-theme-secondary-text">Question Text (Markdown supported)</label>
                                <button type="button" onClick={() => setIsMarkdownHelpVisible(true)} className="text-theme-secondary-text hover:text-accent p-1 rounded-full" aria-label="Markdown help" title="Markdown help">
                                    <InfoIcon />
                                </button>
                            </div>
                            <textarea id="questionText" value={questionText} onChange={e => setQuestionText(e.target.value)} required rows={4}
                                className="w-full p-2 bg-theme-surface-2 border border-theme-border rounded-md focus:ring-accent focus:border-accent"
                            />
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-theme-secondary-text mb-1">Image (Optional)</label>
                            {imageUrl ? (
                                <div className="mt-2 text-center">
                                    <img src={imageUrl} alt="Question preview" className="max-h-48 w-auto inline-block rounded-md border border-theme-border bg-theme-surface-2" />
                                    <button type="button" onClick={() => setImageUrl('')} className="mt-2 text-sm text-red-500 hover:underline">Remove Image</button>
                                </div>
                            ) : (
                                <label htmlFor="image-upload" className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-theme-border border-dashed rounded-md cursor-pointer hover:border-accent">
                                    <div className="space-y-1 text-center">
                                        <UploadIcon />
                                        <div className="flex text-sm text-theme-secondary-text">
                                            <p className="pl-1">Upload a file or drag and drop</p>
                                        </div>
                                        <p className="text-xs text-theme-secondary-text">PNG, JPG, GIF up to 2MB</p>
                                    </div>
                                    <input id="image-upload" name="image-upload" type="file" className="sr-only" accept="image/png, image/jpeg, image/gif" onChange={handleImageChange} />
                                </label>
                            )}
                        </div>

                        <div className="mb-4">
                            <label htmlFor="explanation" className="block text-sm font-medium text-theme-secondary-text">Explanation (Optional, Markdown supported)</label>
                            <p className="text-xs text-theme-secondary-text/80 mb-1">Shown to the user if they answer incorrectly.</p>
                            <textarea id="explanation" value={explanation} onChange={e => setExplanation(e.target.value)} rows={3}
                                className="w-full p-2 bg-theme-surface-2 border border-theme-border rounded-md focus:ring-accent focus:border-accent"
                            />
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-theme-secondary-text mb-2">Options</label>
                            <div className="space-y-3">
                            {options.map((opt, index) => (
                                <div key={index} className="flex items-center gap-3">
                                    <input type="radio" name="correct-option" checked={opt.isCorrect} onChange={() => handleCorrectChange(index)}
                                        className="form-radio h-5 w-5 text-accent bg-theme-surface-2 border-theme-border focus:ring-accent" />
                                    <input type="text" value={opt.text} onChange={e => handleOptionChange(index, e.target.value)} required
                                        className="flex-grow p-2 bg-theme-surface-2 border border-theme-border rounded-md focus:ring-accent focus:border-accent" />
                                    <button type="button" onClick={() => removeOption(index)} disabled={options.length <= 2}
                                        className="p-1.5 text-red-500 rounded-full hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed">
                                        <DeleteIcon />
                                    </button>
                                </div>
                            ))}
                            </div>
                            <button type="button" onClick={addOption} className="mt-4 text-sm flex items-center gap-1 text-accent font-semibold">
                            <AddIcon/> Add Option
                            </button>
                        </div>

                        <div className="flex justify-end gap-4">
                            <button type="button" onClick={onClose} className="px-6 py-2 bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover border border-theme-border">Cancel</button>
                            <button type="submit" className="px-6 py-2 bg-secondary text-white font-semibold rounded-md hover:bg-accent">Save Question</button>
                        </div>
                    </form>
                </div>
            </div>
            {isMarkdownHelpVisible && <MarkdownHelpModal onClose={() => setIsMarkdownHelpVisible(false)} />}
        </>
    );
}

export default QuestionForm;