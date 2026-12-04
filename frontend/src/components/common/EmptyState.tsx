import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D3DAD5] bg-white px-6 py-12 text-center">
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1F5F3] text-[#64716D]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#182329]">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] text-[#64716D] leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
