import React from 'react';
import { XIcon } from './Icons';

interface CSVInstructionsModalProps {
    onClose: () => void;
}

const CSVInstructionsModal: React.FC<CSVInstructionsModalProps> = ({ onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-theme-surface rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] p-8 border border-theme-border" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-theme-primary-text">CSV Import Instructions</h2>
                    <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-theme-hover"><XIcon /></button>
                </div>

                <div className="space-y-4 text-theme-secondary-text overflow-y-auto max-h-[60vh] pr-2">
                    <p>To import questions from a CSV file, please format your file according to the following structure:</p>

                    <div className="p-4 bg-theme-surface-2 border border-theme-border rounded-md">
                        <h3 className="font-semibold text-theme-primary-text mb-2">Column Structure</h3>
                        <p className="text-sm">
                            <code className="text-sm">Question Text, Explanation, Option A, Option B, ..., Correct Answer</code>
                        </p>
                    </div>

                    <ul className="list-disc list-inside space-y-2">
                        <li>The first column must be the question text.</li>
                        <li>The second column must be the explanation. It can be left empty, but the comma is still required.</li>
                        <li>The following columns are for the multiple-choice options. You can have as many options as you need.</li>
                        <li>The very last column must be the correct answer.</li>
                    </ul>

                    <div>
                        <h3 className="font-semibold text-theme-primary-text mb-2">Specifying the Correct Answer</h3>
                        <p>You can specify the correct answer in two ways:</p>
                        <ul className="list-disc list-inside space-y-1 mt-2 ml-4 text-sm">
                            <li><strong>By Letter:</strong> Use 'A' for the first option, 'B' for the second, and so on. (e.g., <code className="text-sm">C</code>)</li>
                            <li><strong>By Full Text:</strong> Write out the exact text of the correct option. (e.g., <code className="text-sm">Paris</code>)</li>
                        </ul>
                    </div>

                     <div>
                        <h3 className="font-semibold text-theme-primary-text mb-2">Handling Special Characters</h3>
                        <p>If your question or options contain commas, newlines, or double quotes, you must enclose the entire field in double quotes (<code className="text-sm">"..."</code>). To include a double quote within a quoted field, use two double quotes (<code className="text-sm">""</code>).</p>
                    </div>

                    <div>
                        <h3 className="font-semibold text-theme-primary-text mb-2">Example</h3>
                        <pre className="p-3 bg-theme-surface-2 border border-theme-border rounded-md text-sm overflow-x-auto">
                            <code>
{`"What is the capital of France?","Paris is the capital and most populous city of France.",London,Paris,Berlin,Madrid,Paris
"Which planet is known as the ""Red Planet""?","Mars is often called the Red Planet because of its reddish appearance.",Earth,Mars,Jupiter,Saturn,B
"What is 2+2?",,Four,Three,Two,4,Four`}
                            </code>
                        </pre>
                         <p className="text-xs mt-1 text-theme-secondary-text">Note the last line has an empty explanation field.</p>
                    </div>
                     <p className="font-medium text-theme-primary-text pt-2 border-t border-theme-border">
                        <strong>Note:</strong> Images cannot be imported via CSV. You must add or edit questions manually to upload an image.
                    </p>
                </div>

                <div className="mt-8 flex justify-end">
                    <button type="button" onClick={onClose} className="px-6 py-2 bg-secondary text-white font-semibold rounded-md hover:bg-accent">
                        Got it
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CSVInstructionsModal;