import React from 'react';
import { AgeResultDetails } from '../types';
import StatCard from './StatCard';
import { CalendarIcon, ClockIcon, GiftIcon, ShareIcon } from '../constants';

interface AgeResultProps {
  age: AgeResultDetails;
  showShareButton: boolean;
  onShare: () => void;
}

const AgeResult: React.FC<AgeResultProps> = ({ age, showShareButton, onShare }) => {
  return (
    <div className="w-full max-w-md mx-auto mt-6 animate-fade-in-up">
      <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6 relative">
        {showShareButton && (
          <button 
            onClick={onShare} 
            className="absolute top-4 right-4 text-gray-400 hover:text-orange-500 p-2 rounded-full hover:bg-gray-100" 
            aria-label="Share result"
          >
            <ShareIcon />
          </button>
        )}

        <div className="text-center border-b border-gray-200 pb-4">
          <h2 className="text-lg text-gray-500">Your Age Is</h2>
          <p className="text-3xl font-bold text-gray-800">
            {age.years} <span className="text-2xl font-medium text-gray-600">years</span>, {age.months} <span className="text-2xl font-medium text-gray-600">months</span>, {age.days} <span className="text-2xl font-medium text-gray-600">days</span>
          </p>
        </div>

        <div className="space-y-4">
            { (age.nextBirthday.months > 0 || age.nextBirthday.days > 0) ? (
                 <StatCard
                    icon={<GiftIcon />}
                    title="Next Birthday"
                    value={`${age.nextBirthday.months} months, ${age.nextBirthday.days} days`}
                />
            ) : (
                 <StatCard
                    icon={<GiftIcon />}
                    title="Next Birthday"
                    value="🎉 It's Today! Happy Birthday! 🎉"
                 />
            )}
         
        </div>

        <div>
          <h3 className="text-xl font-semibold text-gray-700 mb-4 text-center">Summary</h3>
          <div className="grid grid-cols-2 gap-4 text-center">
             <StatCard
                icon={<CalendarIcon />}
                title="Total Months"
                value={age.summary.totalMonths.toLocaleString()}
                isSmall={true}
              />
              <StatCard
                icon={<CalendarIcon />}
                title="Total Weeks"
                value={age.summary.totalWeeks.toLocaleString()}
                isSmall={true}
              />
               <StatCard
                icon={<CalendarIcon />}
                title="Total Days"
                value={age.summary.totalDays.toLocaleString()}
                isSmall={true}
              />
              <StatCard
                icon={<ClockIcon />}
                title="Total Hours"
                value={age.summary.totalHours.toLocaleString()}
                isSmall={true}
              />
               <StatCard
                icon={<ClockIcon />}
                title="Total Minutes"
                value={age.summary.totalMinutes.toLocaleString()}
                isSmall={true}
              />
              <StatCard
                icon={<ClockIcon />}
                title="Total Seconds"
                value={age.summary.totalSeconds.toLocaleString()}
                isSmall={true}
              />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgeResult;