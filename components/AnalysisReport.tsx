
import React from 'react';
import Markdown from 'react-markdown';

interface AnalysisReportProps {
  report: string;
}

const AnalysisReportSafe: React.FC<AnalysisReportProps> = ({ report }) => {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-lg h-[400px] flex flex-col">
      <div className="flex items-center gap-2 mb-4 border-b border-slate-700 pb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <h2 className="text-xl font-bold text-slate-100">Market Scan Report</h2>
      </div>
      
      <div className="overflow-y-auto custom-scrollbar flex-grow pr-2 markdown-body">
        <Markdown>{report}</Markdown>
      </div>
    </div>
  );
}

export default AnalysisReportSafe;
