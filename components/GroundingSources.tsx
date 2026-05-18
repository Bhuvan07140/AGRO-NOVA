
import React from 'react';
import { GroundingSource } from '../types';

interface Props {
  sources: GroundingSource[];
}

const GroundingSources: React.FC<Props> = ({ sources }) => {
  if (sources.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-slate-200">
      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Sources & References</h4>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, index) => (
          <a
            key={index}
            href={source.uri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors"
          >
            <i className="fa-solid fa-link mr-1 opacity-70"></i>
            {source.title || 'Source'}
          </a>
        ))}
      </div>
    </div>
  );
};

export default GroundingSources;
