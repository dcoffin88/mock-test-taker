import React from 'react';
import { XIcon } from './Icons';

interface MarkdownHelpModalProps {
    onClose: () => void;
}

const MarkdownHelpModal: React.FC<MarkdownHelpModalProps> = ({ onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-theme-surface rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] p-8 border border-theme-border" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-theme-primary-text">Markdown Formatting Guide</h2>
                    <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-theme-hover"><XIcon /></button>
                </div>

                <div className="space-y-4 text-theme-secondary-text overflow-y-auto max-h-[60vh] pr-2 markdown-content">
                    <p>Use Markdown to format your question text. Here are some common examples:</p>

                    <table className="w-full text-sm border-collapse">
                        <thead className="text-left">
                            <tr>
                                <th className="p-2 border-b border-theme-border font-semibold text-theme-primary-text">Style</th>
                                <th className="p-2 border-b border-theme-border font-semibold text-theme-primary-text">Markdown</th>
                                <th className="p-2 border-b border-theme-border font-semibold text-theme-primary-text">Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="p-2 border-b border-theme-border">Bold</td>
                                <td className="p-2 border-b border-theme-border"><code>**Bold Text**</code></td>
                                <td className="p-2 border-b border-theme-border"><strong>Bold Text</strong></td>
                            </tr>
                            <tr>
                                <td className="p-2 border-b border-theme-border">Italic</td>
                                <td className="p-2 border-b border-theme-border"><code>*Italic Text*</code></td>
                                <td className="p-2 border-b border-theme-border"><em>Italic Text</em></td>
                            </tr>
                             <tr>
                                <td className="p-2 border-b border-theme-border align-top">Unordered List</td>
                                <td className="p-2 border-b border-theme-border"><pre className="whitespace-pre-wrap bg-transparent p-0 font-sans"><code>* Item 1<br/>* Item 2</code></pre></td>
                                <td className="p-2 border-b border-theme-border">
                                    <ul className="list-disc list-inside">
                                        <li>Item 1</li>
                                        <li>Item 2</li>
                                    </ul>
                                </td>
                            </tr>
                             <tr>
                                <td className="p-2 border-b border-theme-border align-top">Ordered List</td>
                                <td className="p-2 border-b border-theme-border"><pre className="whitespace-pre-wrap bg-transparent p-0 font-sans"><code>1. First Item<br/>2. Second Item</code></pre></td>
                                <td className="p-2 border-b border-theme-border">
                                    <ol className="list-decimal list-inside">
                                        <li>First Item</li>
                                        <li>Second Item</li>
                                    </ol>
                                </td>
                            </tr>
                             <tr>
                                <td className="p-2 border-b border-theme-border">Inline Code</td>
                                <td className="p-2 border-b border-theme-border"><code>`inline code`</code></td>
                                <td className="p-2 border-b border-theme-border"><code>inline code</code></td>
                            </tr>
                        </tbody>
                    </table>
                    
                    <p className="pt-4 text-xs">
                        The question text will be rendered as HTML in the test and results screens.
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

export default MarkdownHelpModal;
