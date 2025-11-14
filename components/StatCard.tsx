import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  isSmall?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ icon, title, value, isSmall = false }) => {
  if (isSmall) {
    return (
        <div className="bg-gray-100/70 p-4 rounded-lg flex flex-col items-center justify-center">
            <div className="text-orange-500 mb-2">{icon}</div>
            <p className="text-xs text-gray-500">{title}</p>
            <p className="text-md font-bold text-gray-800">{value}</p>
        </div>
    );
  }

  return (
    <div className="flex items-center bg-gray-100/70 p-4 rounded-lg">
      <div className="p-3 rounded-full bg-white mr-4 text-orange-500 shadow-inner-sm">
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-lg font-semibold text-gray-800">{value}</p>
      </div>
    </div>
  );
};

export default StatCard;