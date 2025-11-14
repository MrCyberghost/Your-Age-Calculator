
import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { AgeResultDetails, Reminder, Duration, WorkDuration } from './types';
import AgeResult from './components/AgeResult';
import { 
  AddMembersIcon, 
  AgeCalculatorIcon, 
  AgeComparisonIcon, 
  ArrowLeftIcon, 
  DateCalculatorIcon, 
  LeapYearIcon, 
  MenuIcon, 
  MoreAppsIcon, 
  PlanetaryAgeIcon, 
  RateUsIcon, 
  ShareIcon, 
  TrashIcon,
  CalendarIcon,
  MonthlyCalendarIcon,
  CopyIcon,
  CheckIcon,
  SettingsIcon,
  DateFormatIcon,
  TimeFormatIcon,
  ReminderIcon,
  CalendarWeekStartIcon,
  LanguagesIcon,
  MoonIcon,
  ShowShareIcon,
  StarIcon,
  HelpIcon,
  FeedbackIcon,
  ChevronDownIcon,
  WorkingTimeIcon,
} from './constants';

interface AppSettings {
  use24HourFormat: boolean;
  showShareButton: boolean;
  isDarkMode: boolean;
  dateFormat: 'dd/MM/YYYY' | 'MM/dd/YYYY' | 'YYYY-MM-dd';
  reminderTime: string; // HH:mm
  firstDayOfWeek: 'Sunday' | 'Monday';
}

interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  max?: string;
  'aria-label': string;
  placeholder?: string;
  className?: string;
}

const DateInput: React.FC<DateInputProps> = ({ value, onChange, max, 'aria-label': ariaLabel, placeholder = 'DD/MM/YYYY', className }) => {
    const [displayValue, setDisplayValue] = useState('');

    useEffect(() => {
        if (value) {
            const parts = value.split('-');
            if (parts.length === 3) {
                const [y, m, d] = parts;
                setDisplayValue(`${d}/${m}/${y}`);
            } else {
              setDisplayValue('');
            }
        } else {
            setDisplayValue('');
        }
    }, [value]);

    const handleDisplayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const typedValue = e.target.value;
        // Clean up input value
        let cleanValue = typedValue.replace(/\D/g, '');

        // Day validation
        if (cleanValue.length >= 1) {
            // If first digit is > 3, prepend '0'
            if (parseInt(cleanValue[0]) > 3) {
                cleanValue = '0' + cleanValue[0];
            }
        }
        if (cleanValue.length >= 2) {
            const day = parseInt(cleanValue.substring(0, 2));
            if (day > 31) {
                cleanValue = '31' + cleanValue.substring(2);
            }
            if (day === 0) {
                cleanValue = '01' + cleanValue.substring(2);
            }
        }

        // Month validation
        if (cleanValue.length >= 3) {
            // If month's first digit > 1, prepend '0'
            if (parseInt(cleanValue[2]) > 1) {
                cleanValue = cleanValue.substring(0, 2) + '0' + cleanValue.substring(2);
            }
        }
        if (cleanValue.length >= 4) {
            const month = parseInt(cleanValue.substring(2, 4));
            if (month > 12) {
                cleanValue = cleanValue.substring(0, 2) + '12' + cleanValue.substring(4);
            }
            if (month === 0) {
                cleanValue = cleanValue.substring(0, 2) + '01' + cleanValue.substring(4);
            }
        }

        // Add slashes for formatting, limit to 8 digits
        let formattedValue = cleanValue.substring(0, 8);
        if (formattedValue.length > 4) {
            formattedValue = `${formattedValue.substring(0, 2)}/${formattedValue.substring(2, 4)}/${formattedValue.substring(4)}`;
        } else if (formattedValue.length > 2) {
            formattedValue = `${formattedValue.substring(0, 2)}/${formattedValue.substring(2)}`;
        }

        setDisplayValue(formattedValue);
        
        // Update parent state if format is complete and valid
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(formattedValue)) {
            const [d, m, y] = formattedValue.split('/');
            const dayNum = parseInt(d, 10);
            const monthNum = parseInt(m, 10);
            const yearNum = parseInt(y, 10);
            
            // Final check on date validity (e.g., 31/04/2023)
            const date = new Date(yearNum, monthNum - 1, dayNum);
            if (date.getFullYear() === yearNum && date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
                const isoDate = `${yearNum}-${monthNum.toString().padStart(2, '0')}-${dayNum.toString().padStart(2, '0')}`;
                onChange(isoDate);
            } else {
                 onChange(''); // Not a valid date
            }
        } else {
            onChange(''); // Not a full date yet
        }
    };

    const handlePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
    };

    return (
        <div className={`relative ${className || 'w-full'}`}>
            <input
                type="text"
                placeholder={placeholder}
                value={displayValue}
                onChange={handleDisplayChange}
                className="w-full p-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all pr-12"
                aria-label={ariaLabel}
            />
            <div className="absolute inset-y-0 right-0 flex items-center justify-center w-12 text-gray-500">
                <CalendarIcon/>
                <input
                    type="date"
                    value={value}
                    onChange={handlePickerChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    max={max}
                    aria-label={ariaLabel ? `Open date picker for ${ariaLabel}` : "Open date picker"}
                    tabIndex={-1}
                />
            </div>
        </div>
    );
};


const App: React.FC = () => {
  // Global State
  const [activeView, setActiveView] = useState('home');
  const [viewTitle, setViewTitle] = useState('Age Calculator');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({ general: true, developer: true });


  // Settings State
  const [settings, setSettings] = useState<AppSettings>({
    use24HourFormat: false,
    showShareButton: true,
    isDarkMode: false,
    dateFormat: 'dd/MM/YYYY',
    reminderTime: '07:00',
    firstDayOfWeek: 'Sunday',
  });

  // Age Calculator State
  const [dob, setDob] = useState<string>('');
  const [age, setAge] = useState<AgeResultDetails | null>(null);
  const [error, setError] = useState<string>('');

  // Reminders ("Birthday Reminders") State
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [reminderName, setReminderName] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderError, setReminderError] = useState('');
  const [todaysBirthdays, setTodaysBirthdays] = useState<Reminder[]>([]);

  // Birthday Wish Generator State
  const [wishType, setWishType] = useState('Heartfelt');
  const [generatedWish, setGeneratedWish] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [wishError, setWishError] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);


  // Date-to-Date Calculator State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [duration, setDuration] = useState<Duration | null>(null);
  const [durationError, setDurationError] = useState('');

  // Leap Year Calculator State
  const [startYear, setStartYear] = useState<string>(new Date().getFullYear().toString());
  const [endYear, setEndYear] = useState<string>((new Date().getFullYear() + 20).toString());
  const [leapYearsList, setLeapYearsList] = useState<number[]>([]);
  const [leapYearError, setLeapYearError] = useState<string>('');

  // Planetary Age State
  const [planetaryDob, setPlanetaryDob] = useState<string>('');
  const [planetaryAges, setPlanetaryAges] = useState<{planet: string; age: string}[] | null>(null);
  const [planetaryAgeError, setPlanetaryAgeError] = useState<string>('');

  // Age Comparison State
  const [person1Dob, setPerson1Dob] = useState<string>('');
  const [person2Dob, setPerson2Dob] = useState<string>('');
  const [ageDifference, setAgeDifference] = useState<Duration & { older: string } | null>(null);
  const [ageComparisonError, setAgeComparisonError] = useState<string>('');
  
  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());

  // Working Time Calculator State
  const [workStartDate, setWorkStartDate] = useState('');
  const [workEndDate, setWorkEndDate] = useState('');
  const [holidays, setHolidays] = useState('');
  const [includeEndDate, setIncludeEndDate] = useState(true);
  const [workDuration, setWorkDuration] = useState<WorkDuration | null>(null);
  const [workDurationError, setWorkDurationError] = useState('');


  // Load reminders and settings from localStorage on mount
  useEffect(() => {
    try {
      const storedReminders = localStorage.getItem('birthdayReminders');
      if (storedReminders) setReminders(JSON.parse(storedReminders));
      const storedSettings = localStorage.getItem('ageAppSettings');
      if (storedSettings) {
        const parsedSettings = JSON.parse(storedSettings);
        // Ensure new settings have default values if not in storage
        setSettings(prevSettings => ({...prevSettings, ...parsedSettings}));
      }
    } catch (error) {
      console.error("Failed to parse from localStorage", error);
    }
  }, []);

  // Save reminders and settings to localStorage on change
  useEffect(() => {
    localStorage.setItem('birthdayReminders', JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem('ageAppSettings', JSON.stringify(settings));
    // Apply dark mode
    if (settings.isDarkMode) {
        document.body.classList.add('dark');
    } else {
        document.body.classList.remove('dark');
    }
  }, [settings]);

  // Check for today's birthdays whenever reminders change
  useEffect(() => {
    const today = new Date();
    const todayMonth = today.getMonth() + 1;
    const todayDay = today.getDate();

    const todaysBdays = reminders.filter(reminder => {
      if (!reminder?.date || typeof reminder.date !== 'string') return false;
      const parts = reminder.date.split('-');
      if (parts.length < 3) return false;
      const [ , month, day] = parts.map(Number);
      return month === todayMonth && day === todayDay;
    });
    setTodaysBirthdays(todaysBdays);
  }, [reminders]);
  
  // Handlers
  const handleNavigate = (view: string, title: string) => {
    setActiveView(view);
    setViewTitle(title);
    setIsMenuOpen(false); // Close menu on navigation
    // Reset states
    setAge(null); setError('');
    setDuration(null); setDurationError('');
    setWorkDuration(null); setWorkDurationError('');
    setLeapYearsList([]); setLeapYearError('');
    setPlanetaryAges(null); setPlanetaryAgeError('');
    setAgeDifference(null); setAgeComparisonError('');
    setGeneratedWish(''); setWishError(''); setIsGenerating(false);
  };
  
  const handleBack = () => {
    handleNavigate('home', 'Age Calculator');
  };

  const handleToggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const calculateAge = useCallback(() => {
    if (!dob) {
      setError('Please select your date of birth.');
      setAge(null);
      return;
    }
    const [year, month, day] = dob.split('-').map(Number);
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    if (birthDate > today) {
      setError('Date of birth cannot be in the future.');
      setAge(null);
      return;
    }
    setError('');
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    let days = today.getDate() - birthDate.getDate();
    if (days < 0) {
      months--;
      days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const totalDays = Math.floor((today.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
    let nextBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    if (today > nextBirthday) {
      nextBirthday.setFullYear(today.getFullYear() + 1);
    }
    let nextBdayMonths = nextBirthday.getMonth() - today.getMonth();
    let nextBdayDays = nextBirthday.getDate() - today.getDate();
    if (nextBdayDays < 0) {
      nextBdayMonths--;
      nextBdayDays += new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    }
    if (nextBdayMonths < 0) nextBdayMonths += 12;
    if (today.getMonth() === birthDate.getMonth() && today.getDate() === birthDate.getDate()) {
        nextBdayMonths = 0;
        nextBdayDays = 0;
    }
    setAge({
      years, months, days,
      summary: {
        totalMonths: years * 12 + months,
        totalWeeks: Math.floor(totalDays / 7),
        totalDays,
        totalHours: totalDays * 24,
        totalMinutes: totalDays * 24 * 60,
        totalSeconds: totalDays * 24 * 60 * 60
      },
      nextBirthday: { months: nextBdayMonths, days: nextBdayDays }
    });
  }, [dob]);

  const handleAddReminder = () => {
    if (!reminderName.trim() || !reminderDate) {
      setReminderError('Please provide a name and a date.');
      return;
    }
    setReminderError('');
    const newReminder: Reminder = { id: Date.now().toString(), name: reminderName.trim(), date: reminderDate };
    setReminders(prev => [...prev, newReminder].sort((a, b) => {
        const dateA = a.date || '';
        const dateB = b.date || '';
        if (dateA.length < 6 || dateB.length < 6) return 0;
        try {
            const timeA = new Date(`2000-${dateA.substring(5)}`).getTime();
            const timeB = new Date(`2000-${dateB.substring(5)}`).getTime();
            if (isNaN(timeA)) return 1;
            if (isNaN(timeB)) return -1;
            return timeA - timeB;
        } catch (e) {
            return 0;
        }
    }));
    setReminderName('');
    setReminderDate('');
  };

  const handleDeleteReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
  };
  
  const calculateDuration = () => {
    if (!startDate || !endDate) {
      setDurationError('Please select both dates.');
      setDuration(null);
      return;
    }
    const [y1, m1, day1] = startDate.split('-').map(Number);
    let d1 = new Date(y1, m1 - 1, day1);
    const [y2, m2, day2] = endDate.split('-').map(Number);
    let d2 = new Date(y2, m2 - 1, day2);

    if (d1 > d2) [d1, d2] = [d2, d1];
    setDurationError('');
    let years = d2.getFullYear() - d1.getFullYear();
    let months = d2.getMonth() - d1.getMonth();
    let days = d2.getDate() - d1.getDate();
    if (days < 0) {
      months--;
      days += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const totalDays = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    setDuration({ years, months, days, totalDays });
  };

  const calculateWorkDuration = () => {
    if (!workStartDate || !workEndDate) {
      setWorkDurationError('Please select both start and end dates.');
      setWorkDuration(null);
      return;
    }
    const d1 = new Date(workStartDate + 'T00:00:00');
    const d2 = new Date(workEndDate + 'T00:00:00');

    if (d1 > d2) {
      setWorkDurationError('Start date cannot be after end date.');
      setWorkDuration(null);
      return;
    }

    setWorkDurationError('');
    const holidaySet = new Set<string>();
    holidays.split(/[\s,]+/).forEach(h => {
        if (h.trim()) {
            const parts = h.trim().split('/');
            if (parts.length === 3) {
                const [d, m, y] = parts;
                if (!isNaN(parseInt(d)) && !isNaN(parseInt(m)) && !isNaN(parseInt(y))) {
                    const isoDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                    holidaySet.add(isoDate);
                }
            }
        }
    });

    let workDays = 0;
    let weekends = 0;
    let holidaysCount = 0;
    
    let currentDate = new Date(d1);
    const lastDate = new Date(d2);

    const loopEndDate = includeEndDate ? lastDate : new Date(lastDate.setDate(lastDate.getDate() - 1));
    
    if (d1 > loopEndDate) { // Handle case where range is 0 days and end date is excluded
        setWorkDuration({ workDays: 0, weekends: 0, holidays: 0, totalDays: 0 });
        return;
    }

    while (currentDate <= loopEndDate) {
        const dayOfWeek = currentDate.getDay();
        const isoDate = currentDate.toISOString().split('T')[0];
        
        if (holidaySet.has(isoDate)) {
            holidaysCount++;
        } else if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
            weekends++;
        } else {
            workDays++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    const totalDays = Math.floor((loopEndDate.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    setWorkDuration({ workDays, weekends, holidays: holidaysCount, totalDays });
  };

  const findLeapYears = () => {
    const start = parseInt(startYear, 10);
    const end = parseInt(endYear, 10);
    if (isNaN(start) || isNaN(end) || start < 1 || end < 1) {
      setLeapYearError('Please enter valid years.'); setLeapYearsList([]); return;
    }
    if (start > end) {
      setLeapYearError('Start year must be before end year.'); setLeapYearsList([]); return;
    }
    if (end - start > 200) {
      setLeapYearError('Please select a range of 200 years or less.'); setLeapYearsList([]); return;
    }
    setLeapYearError('');
    const years = [];
    for (let year = start; year <= end; year++) {
      if ((year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0)) {
        years.push(year);
      }
    }
    setLeapYearsList(years);
  };

  const calculatePlanetaryAge = useCallback(() => {
    if (!planetaryDob) {
      setPlanetaryAgeError('Please select a date of birth.'); setPlanetaryAges(null); return;
    }
    const [year, month, day] = planetaryDob.split('-').map(Number);
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    if (birthDate > today) {
      setPlanetaryAgeError('Date of birth cannot be in the future.'); setPlanetaryAges(null); return;
    }
    setPlanetaryAgeError('');
    const ageInEarthDays = (today.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24);
    const orbitalPeriods = { Mercury: 87.97, Venus: 224.7, Earth: 365.25, Mars: 686.98, Jupiter: 4332.59, Saturn: 10759.22 };
    const ages = Object.entries(orbitalPeriods).map(([planet, period]) => {
      const ageInPlanetYearsDecimal = ageInEarthDays / period;
      const years = Math.floor(ageInPlanetYearsDecimal);
      const monthsDecimal = (ageInPlanetYearsDecimal - years) * 12;
      const months = Math.floor(monthsDecimal);
      const days = Math.floor((monthsDecimal - months) * 30.44); // Using Earth's average days in a month as an approximation
      return { planet, age: `${years}y ${months}m ${days}d` };
    });
    setPlanetaryAges(ages);
  }, [planetaryDob]);

  const calculateAgeComparison = () => {
    if (!person1Dob || !person2Dob) {
      setAgeComparisonError('Please select both dates of birth.'); setAgeDifference(null); return;
    }
    // Fix: Parse YYYY-MM-DD strings manually to avoid timezone issues.
    const [y1, m1, day1] = person1Dob.split('-').map(Number);
    const [y2, m2, day2] = person2Dob.split('-').map(Number);
    let d1 = new Date(y1, m1 - 1, day1);
    let d2 = new Date(y2, m2 - 1, day2);

    if (d1.getTime() === d2.getTime()) {
      setAgeComparisonError('Dates are the same. Age difference is zero.'); setAgeDifference(null); return;
    }
    setAgeComparisonError('');
    const older = d1 < d2 ? 'Person 1' : 'Person 2';
    if (d1 > d2) [d1, d2] = [d2, d1];
    let years = d2.getFullYear() - d1.getFullYear();
    let months = d2.getMonth() - d1.getMonth();
    let days = d2.getDate() - d1.getDate();
    if (days < 0) {
      months--;
      days += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const totalDays = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    setAgeDifference({ years, months, days, totalDays, older });
  };

  const handleShareApp = async () => {
    const shareData = {
      title: 'Age Calculator',
      text: 'Check out this cool age calculator app!',
    };
    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        alert('Share functionality is not supported on this browser.');
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Error sharing:', err);
        alert('An error occurred while sharing.');
      }
    }
  };

  const handleShareResult = async () => {
    if (!age) return;
    const shareText = `I am ${age.years} years, ${age.months} months, and ${age.days} days old! Check out this app to find your age.`;
    const shareData = {
      title: 'My Age Calculation',
      text: shareText,
    };
    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        alert('Share functionality is not supported on this browser.');
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Error sharing:', err);
        alert('An error occurred while sharing.');
      }
    }
  };
  
  const showComingSoon = () => alert('This feature is coming soon!');

  const formatDisplayDate = (dateString: string, currentSettings: AppSettings) => {
    if (!dateString) return '';
    const parts = dateString.split('-');
    if (parts.length !== 3) return dateString;
    const [year, month, day] = parts;

    switch (currentSettings.dateFormat) {
      case 'MM/dd/YYYY': return `${month}/${day}/${year}`;
      case 'YYYY-MM-dd': return dateString;
      case 'dd/MM/YYYY':
      default: return `${day}/${month}/${year}`;
    }
  };

  const handleGenerateWish = async () => {
    if (todaysBirthdays.length === 0) return;
    setIsGenerating(true);
    setGeneratedWish('');
    setWishError('');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const names = todaysBirthdays.map(b => b.name).join(', ');
      const prompt = `Write a ${wishType.toLowerCase()} birthday wish for ${names}. Keep it under 50 words.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      setGeneratedWish(response.text);
    } catch (err) {
      console.error("Error generating wish:", err);
      setWishError('Sorry, something went wrong while generating the wish.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyWish = () => {
    if (!generatedWish) return;
    navigator.clipboard.writeText(generatedWish).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000); // Reset after 2 seconds
    });
  };

  // Components
  const Header = () => (
    <header className="w-full max-w-md bg-gray-50/80 backdrop-blur-sm fixed top-0 left-1/2 -translate-x-1/2 z-10 flex items-center justify-between p-4 border-b border-gray-200">
      {activeView === 'home' ? (
        <div className="relative">
          <button onClick={() => setIsMenuOpen(prev => !prev)} className="text-gray-600 hover:text-orange-500" aria-label="Menu">
            <MenuIcon />
          </button>
          {isMenuOpen && <Menu />}
        </div>
      ) : (
        <button onClick={handleBack} className="text-gray-600 hover:text-orange-500" aria-label="Go back">
          <ArrowLeftIcon />
        </button>
      )}
      <h1 className="text-xl font-bold text-gray-800">{viewTitle}</h1>
      <div className="w-6"></div> {/* Spacer */}
    </header>
  );

  const Menu = () => (
    <div className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-xl py-1 animate-fade-in-up origin-top-left" style={{animationDuration: '0.2s'}}>
      <a href="#" onClick={(e) => { e.preventDefault(); handleNavigate('settings', 'Settings'); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
        <SettingsIcon /> <span className="ml-3">Settings</span>
      </a>
      <a href="#" onClick={(e) => { e.preventDefault(); handleShareApp(); setIsMenuOpen(false); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
        <ShareIcon /> <span className="ml-3">Share App</span>
      </a>
      <a href="#" onClick={(e) => { e.preventDefault(); showComingSoon(); setIsMenuOpen(false); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
        <RateUsIcon /> <span className="ml-3">Rate Us</span>
      </a>
      <a href="#" onClick={(e) => { e.preventDefault(); showComingSoon(); setIsMenuOpen(false); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
        <MoreAppsIcon /> <span className="ml-3">More Apps</span>
      </a>
    </div>
  );

  const HomeView = () => (
    <div className="w-full max-w-md mx-auto p-4 pt-0">
       <div className="grid grid-cols-2 gap-4">
          <FeatureButton title="Age Calculator" icon={<AgeCalculatorIcon />} onClick={() => handleNavigate('ageCalculator', 'Age Calculator')} />
          <FeatureButton title="Planetary Age" icon={<PlanetaryAgeIcon />} onClick={() => handleNavigate('planetaryAge', 'Planetary Age')} />
          <FeatureButton title="Date Calculator" icon={<DateCalculatorIcon />} onClick={() => handleNavigate('dateToDate', 'Date Calculator')} />
          <FeatureButton title="Working Time" icon={<WorkingTimeIcon />} onClick={() => handleNavigate('workDuration', 'Working Time')} />
          <FeatureButton title="Age Comparison" icon={<AgeComparisonIcon />} onClick={() => handleNavigate('ageComparison', 'Age Comparison')} />
          <FeatureButton title="Leap Year" icon={<LeapYearIcon />} onClick={() => handleNavigate('leapYear', 'Leap Year')} />
          <FeatureButton title="Birthday Reminders" icon={<AddMembersIcon />} onClick={() => handleNavigate('reminders', 'Birthday Reminders')} />
          <FeatureButton title="Calendar" icon={<MonthlyCalendarIcon />} onClick={() => handleNavigate('calendar', 'Calendar')} />
       </div>
    </div>
  );
  
  const FeatureButton = ({ title, icon, onClick }: { title: string; icon: React.ReactNode; onClick: () => void }) => (
    <button onClick={onClick} className="bg-white p-4 rounded-xl shadow-md flex flex-col items-center justify-center space-y-2 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
      <div className="text-orange-500">{icon}</div>
      <p className="font-semibold text-gray-700 text-center">{title}</p>
    </button>
  );

  const CalendarView = ({ settings }: { settings: AppSettings }) => {
    const today = new Date();
    const currentYear = calendarDate.getFullYear();
    const currentMonth = calendarDate.getMonth();

    const birthdaysInMonth = useMemo(() => {
        const birthdayMap = new Map<number, string[]>();
        reminders.forEach(reminder => {
            if (!reminder.date || typeof reminder.date !== 'string') return;
            const parts = reminder.date.split('-');
            if (parts.length < 3) return;
            const [, month, day] = parts.map(Number);
            if (month === currentMonth + 1) {
                const dayReminders = birthdayMap.get(day) || [];
                birthdayMap.set(day, [...dayReminders, reminder.name]);
            }
        });
        return birthdayMap;
    }, [reminders, currentMonth]);

    const handlePrevMonth = () => {
        setCalendarDate(new Date(currentYear, currentMonth - 1, 1));
    };

    const handleNextMonth = () => {
        setCalendarDate(new Date(currentYear, currentMonth + 1, 1));
    };

    const dayNames = settings.firstDayOfWeek === 'Sunday'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    const generateCalendarGrid = () => {
        const firstDate = new Date(currentYear, currentMonth, 1);
        const firstDayOfMonth = firstDate.getDay(); // Sunday is 0
        const startDayOffset = settings.firstDayOfWeek === 'Sunday'
            ? firstDayOfMonth
            : (firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1);
            
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

        const grid: (number | null)[] = Array(startDayOffset).fill(null);
        for (let i = 1; i <= daysInMonth; i++) {
            grid.push(i);
        }
        return grid;
    };

    const grid = generateCalendarGrid();
    
    const monthName = calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
                <button onClick={handlePrevMonth} className="p-2 rounded-full hover:bg-gray-100" aria-label="Previous month">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-800">
                        {monthName}
                    </h3>
                </div>
                <button onClick={handleNextMonth} className="p-2 rounded-full hover:bg-gray-100" aria-label="Next month">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
                {dayNames.map(day => <div key={day} className="font-medium text-sm text-gray-500">{day}</div>)}
                {grid.map((day, index) => {
                    const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
                    const hasBirthday = day !== null && birthdaysInMonth.has(day);

                    return (
                        <div key={index} className="relative flex flex-col items-center justify-center h-14">
                            {day !== null && (
                                <span className={`flex items-center justify-center w-7 h-7 rounded-full transition-colors text-sm ${
                                    isToday ? 'bg-orange-500 text-white font-bold' : 'text-gray-700'
                                }`}>
                                    {day}
                                </span>
                            )}
                            {hasBirthday && <div className="absolute bottom-1.5 w-1.5 h-1.5 bg-orange-500 rounded-full"></div>}
                        </div>
                    );
                })}
            </div>
        </div>
    );
  };

  const SettingItem = ({ icon, title, subtitle, onClick }: { icon: React.ReactNode; title: string; subtitle?: string; onClick?: () => void }) => (
    <div onClick={onClick} className={`flex items-center p-2 rounded-lg transition-colors ${onClick ? 'hover:bg-gray-100 cursor-pointer' : ''}`}>
      <div className="text-orange-500 w-6 h-6 flex items-center justify-center">{icon}</div>
      <div className="ml-4 flex-grow">
        <p className="font-semibold text-gray-800">{title}</p>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
    </div>
  );
  
  const SettingToggleItem = ({ icon, title, subtitle, checked, onToggle }: { icon: React.ReactNode; title: string; subtitle?: string; checked: boolean; onToggle: () => void }) => (
    <div className="flex items-center p-2">
      <div className="text-orange-500 w-6 h-6 flex items-center justify-center">{icon}</div>
      <div className="ml-4 flex-grow">
        <p className="font-semibold text-gray-800">{title}</p>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
      <label htmlFor={`toggle-${title.replace(/\s+/g, '-')}`} className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onToggle} id={`toggle-${title.replace(/\s+/g, '-')}`} className="sr-only peer" />
        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-orange-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
      </label>
    </div>
  );
  
  const CollapsibleSection: React.FC<{ title: string; isOpen: boolean; onToggle: () => void; children: React.ReactNode }> = ({ title, isOpen, onToggle, children }) => (
    <div className="border-b border-gray-200 py-2 last:border-b-0">
      <button onClick={onToggle} className="w-full flex justify-between items-center text-left p-2 rounded-lg hover:bg-gray-100 transition-colors" aria-expanded={isOpen}>
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        <span className={`text-gray-500 transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDownIcon />
        </span>
      </button>
      <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isOpen ? 'max-h-[1000px] opacity-100 pt-4' : 'max-h-0 opacity-0'}`}>
        <div className="space-y-2">
          {children}
        </div>
      </div>
    </div>
  );
  
  const SettingsView = ({ settings, setSettings, openSections, onToggleSection }: { 
    settings: AppSettings; 
    setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
    openSections: { [key: string]: boolean };
    onToggleSection: (section: string) => void;
  }) => {
    const timeInputRef = useRef<HTMLInputElement>(null);
    const dateFormats: AppSettings['dateFormat'][] = ['dd/MM/YYYY', 'MM/dd/YYYY', 'YYYY-MM-dd'];
  
    const handleDateFormatCycle = () => {
      const currentIndex = dateFormats.indexOf(settings.dateFormat);
      const nextIndex = (currentIndex + 1) % dateFormats.length;
      setSettings(s => ({ ...s, dateFormat: dateFormats[nextIndex] }));
    };

    const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setSettings(s => ({ ...s, reminderTime: e.target.value }));
    };

    const handleFirstDayCycle = () => {
      setSettings(s => ({ ...s, firstDayOfWeek: s.firstDayOfWeek === 'Sunday' ? 'Monday' : 'Sunday' }));
    };
  
    return (
      <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-4 space-y-1">
        <CollapsibleSection title="General" isOpen={openSections.general} onToggle={() => onToggleSection('general')}>
          <SettingItem icon={<DateFormatIcon />} title="Choose date format" subtitle={settings.dateFormat} onClick={handleDateFormatCycle} />
          <SettingToggleItem icon={<TimeFormatIcon />} title="Use 24-hour time format" checked={settings.use24HourFormat} onToggle={() => setSettings(s => ({ ...s, use24HourFormat: !s.use24HourFormat }))} />
          <div className="relative">
            <SettingItem icon={<ReminderIcon />} title="Set Reminder" subtitle={settings.reminderTime} />
            <input 
              type="time" 
              ref={timeInputRef}
              value={settings.reminderTime} 
              onChange={handleTimeChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Set Reminder Time"
            />
          </div>
          <SettingItem icon={<CalendarWeekStartIcon />} title="Calendar first day of week" subtitle={settings.firstDayOfWeek} onClick={handleFirstDayCycle} />
          <SettingItem icon={<LanguagesIcon />} title="Languages" subtitle="English (English)" onClick={showComingSoon} />
          <SettingToggleItem icon={<MoonIcon />} title="Dark Mode" checked={settings.isDarkMode} onToggle={() => setSettings(s => ({ ...s, isDarkMode: !s.isDarkMode }))} />
          <SettingToggleItem icon={<ShowShareIcon />} title="Show result share button" checked={settings.showShareButton} onToggle={() => setSettings(s => ({ ...s, showShareButton: !s.showShareButton }))} />
        </CollapsibleSection>
        
        <CollapsibleSection title="Developer" isOpen={openSections.developer} onToggle={() => onToggleSection('developer')}>
          <SettingItem icon={<StarIcon />} title="Rate the app" subtitle="5 stars" onClick={showComingSoon} />
          <SettingItem icon={<HelpIcon />} title="Help" subtitle="Let me help you!" onClick={showComingSoon} />
          <SettingItem icon={<FeedbackIcon />} title="Feedback" subtitle="drraselrana@gmail.com" onClick={() => { window.location.href = "mailto:drraselrana@gmail.com"; }} />
        </CollapsibleSection>
      </div>
    );
  };

  const renderView = () => {
    switch(activeView) {
      case 'ageCalculator': return (
        <>
          <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <main className="space-y-4">
              <div className="flex flex-col space-y-2">
                <label htmlFor="dob" className="text-sm font-medium text-gray-600">Select your Date of Birth</label>
                <DateInput 
                  aria-label="Select your Date of Birth"
                  value={dob}
                  onChange={setDob}
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>
              <button onClick={calculateAge} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 hover:from-orange-500 hover:to-orange-600 text-white font-bold py-3 px-4 rounded-lg shadow-md transform hover:scale-105 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">
                Calculate
              </button>
              {error && <p className="text-red-500 text-center text-sm mt-2">{error}</p>}
            </main>
          </div>
          {age && <AgeResult age={age} showShareButton={settings.showShareButton} onShare={handleShareResult} />}
        </>
      );
      case 'reminders': return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
          {todaysBirthdays.length > 0 && (
            <div className="bg-green-100 border border-green-300 text-green-700 p-4 rounded-lg text-center animate-fade-in-up">
              <p className="font-bold">🎉 Happy Birthday to: {todaysBirthdays.map(b => b.name).join(', ')}! 🎉</p>
               <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg mt-4 space-y-3">
                  <h3 className="font-semibold text-center text-orange-800">Generate a Birthday Wish!</h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                      <select
                          value={wishType}
                          onChange={(e) => setWishType(e.target.value)}
                          className="flex-grow p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                          aria-label="Select wish type"
                      >
                          <option>Heartfelt</option>
                          <option>Funny</option>
                          <option>Formal</option>
                          <option>Poetic</option>
                      </select>
                      <button
                          onClick={handleGenerateWish}
                          disabled={isGenerating}
                          className="w-full sm:w-auto px-6 py-3 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 disabled:bg-orange-300 transition-all"
                      >
                          {isGenerating ? 'Generating...' : 'Generate'}
                      </button>
                  </div>
                  {wishError && <p className="text-red-500 text-center text-sm">{wishError}</p>}
                  {generatedWish && (
                      <div className="bg-white p-3 rounded-lg relative">
                          <p className="text-gray-700 italic pr-10">"{generatedWish}"</p>
                          <button 
                              onClick={handleCopyWish} 
                              className="absolute top-2 right-2 text-gray-400 hover:text-orange-500 p-2 rounded-full hover:bg-gray-100" 
                              aria-label="Copy wish"
                          >
                              {copySuccess ? <CheckIcon/> : <CopyIcon />}
                          </button>
                      </div>
                  )}
              </div>
            </div>

          )}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <input type="text" placeholder="Name" value={reminderName} onChange={(e) => setReminderName(e.target.value)} className="flex-grow p-3 bg-gray-100 border border-gray-300 rounded-lg placeholder-gray-400 focus:ring-2 focus:ring-orange-500 outline-none transition-all" aria-label="Reminder name" />
              <DateInput
                aria-label="Reminder date"
                value={reminderDate}
                onChange={setReminderDate}
                placeholder="DD/MM/YYYY"
                className="sm:w-auto"
              />
            </div>
            <button onClick={handleAddReminder} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Add Reminder</button>
            {reminderError && <p className="text-red-500 text-center text-sm">{reminderError}</p>}
          </div>
          {reminders.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <ul className="max-h-60 overflow-y-auto pr-2">
                {reminders.map(r => (
                  <li key={r.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg mb-2">
                    <div>
                      <p className="font-semibold text-gray-800">{r.name}</p>
                      <p className="text-sm text-gray-500">{formatDisplayDate(r.date, settings)}</p>
                    </div>
                    <button onClick={() => handleDeleteReminder(r.id)} className="text-gray-400 hover:text-red-500 p-2 rounded-full hover:bg-red-100" aria-label={`Delete reminder for ${r.name}`}><TrashIcon /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
      case 'dateToDate': return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full">
                      <label className="text-sm font-medium text-gray-600">Start Date</label>
                      <div className="mt-1">
                        <DateInput value={startDate} onChange={setStartDate} aria-label="Start date" />
                      </div>
                    </div>
                    <div className="w-full">
                      <label className="text-sm font-medium text-gray-600">End Date</label>
                      <div className="mt-1">
                        <DateInput value={endDate} onChange={setEndDate} aria-label="End date" />
                      </div>
                    </div>
                </div>
                <button onClick={calculateDuration} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Calculate Duration</button>
                {durationError && <p className="text-red-500 text-center text-sm">{durationError}</p>}
            </div>
            {duration && (
                <div className="text-center border-t border-gray-200 pt-4 animate-fade-in-up">
                    <p className="text-2xl font-bold text-gray-800">{duration.years}y {duration.months}m {duration.days}d</p>
                    <p className="text-gray-500 mt-1">({duration.totalDays.toLocaleString()} total days)</p>
                </div>
            )}
        </div>
      );
       case 'workDuration': return (
        <>
            <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="w-full">
                            <label className="text-sm font-medium text-gray-600">Start Date</label>
                            <div className="mt-1">
                                <DateInput value={workStartDate} onChange={setWorkStartDate} aria-label="Work start date" />
                            </div>
                        </div>
                        <div className="w-full">
                            <label className="text-sm font-medium text-gray-600">End Date</label>
                            <div className="mt-1">
                                <DateInput value={workEndDate} onChange={setWorkEndDate} aria-label="Work end date" />
                            </div>
                        </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Holidays (optional)</label>
                      <textarea
                        value={holidays}
                        onChange={(e) => setHolidays(e.target.value)}
                        placeholder="e.g., 25/12/2024, 01/01/2025"
                        className="w-full mt-1 p-3 bg-gray-100 border border-gray-300 rounded-lg placeholder-gray-400 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                        rows={2}
                        aria-label="Holidays"
                      />
                    </div>
                    <div className="flex items-center">
                        <input
                            type="checkbox"
                            id="include-end-date"
                            checked={includeEndDate}
                            onChange={(e) => setIncludeEndDate(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <label htmlFor="include-end-date" className="ml-2 block text-sm text-gray-700">
                            Include end date in calculation
                        </label>
                    </div>
                    <button onClick={calculateWorkDuration} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Calculate Working Time</button>
                    {workDurationError && <p className="text-red-500 text-center text-sm">{workDurationError}</p>}
                </div>
            </div>
            {workDuration && (
                <div className="w-full max-w-md mx-auto mt-6 animate-fade-in-up">
                    <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
                        <div className="text-center border-b border-gray-200 pb-4">
                            <h2 className="text-lg text-gray-500">Working Days</h2>
                            <p className="text-3xl font-bold text-gray-800">{workDuration.workDays}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-center">
                           <div className="bg-gray-100/70 p-3 rounded-lg">
                                <p className="text-xs text-gray-500">Weekends</p>
                                <p className="text-md font-bold text-gray-800">{workDuration.weekends}</p>
                           </div>
                           <div className="bg-gray-100/70 p-3 rounded-lg">
                                <p className="text-xs text-gray-500">Holidays</p>
                                <p className="text-md font-bold text-gray-800">{workDuration.holidays}</p>
                           </div>
                           <div className="bg-gray-100/70 p-3 rounded-lg">
                                <p className="text-xs text-gray-500">Total Days</p>
                                <p className="text-md font-bold text-gray-800">{workDuration.totalDays}</p>
                           </div>
                        </div>
                    </div>
                </div>
            )}
        </>
      );
      case 'leapYear': return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <input type="number" placeholder="Start year" value={startYear} onChange={e => setStartYear(e.target.value)} className="w-full p-3 bg-gray-100 border border-gray-300 rounded-lg placeholder-gray-400 focus:ring-2 focus:ring-orange-500 outline-none" aria-label="Start year" />
                    <input type="number" placeholder="End year" value={endYear} onChange={e => setEndYear(e.target.value)} className="w-full p-3 bg-gray-100 border border-gray-300 rounded-lg placeholder-gray-400 focus:ring-2 focus:ring-orange-500 outline-none" aria-label="End year" />
                </div>
                <button onClick={findLeapYears} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Find Leap Years</button>
                {leapYearError && <p className="text-red-500 text-center text-sm">{leapYearError}</p>}
            </div>
            {leapYearsList.length > 0 && (
                <div className="border-t border-gray-200 pt-4 animate-fade-in-up">
                    <h3 className="text-lg font-semibold text-center text-gray-700 mb-3">Leap Years Found</h3>
                    <div className="flex flex-wrap gap-2 justify-center max-h-48 overflow-y-auto">
                      {leapYearsList.map(year => <span key={year} className="bg-orange-100 text-orange-800 font-semibold px-3 py-1 rounded-full text-sm">{year}</span>)}
                    </div>
                </div>
            )}
        </div>
      );
      case 'planetaryAge': return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <div className="space-y-4">
                <label htmlFor="planetaryDob" className="text-sm font-medium text-gray-600">Select Date of Birth</label>
                <DateInput 
                  aria-label="Select Date of Birth"
                  value={planetaryDob} 
                  onChange={setPlanetaryDob} 
                  max={new Date().toISOString().split("T")[0]}
                />
                <button onClick={calculatePlanetaryAge} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Calculate Planetary Age</button>
                {planetaryAgeError && <p className="text-red-500 text-center text-sm">{planetaryAgeError}</p>}
            </div>
            {planetaryAges && (
                <div className="border-t border-gray-200 pt-4 animate-fade-in-up space-y-2">
                    {planetaryAges.map(p => (
                      <div key={p.planet} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                        <span className="font-semibold text-gray-700">{p.planet}</span>
                        <span className="font-bold text-gray-800">{p.age}</span>
                      </div>
                    ))}
                </div>
            )}
        </div>
      );
      case 'ageComparison': return (
        <div className="w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <div className="space-y-4">
                <div className="flex flex-col gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Person 1's Date of Birth</label>
                      <div className="mt-1">
                        <DateInput 
                          aria-label="Person 1's date of birth"
                          value={person1Dob} 
                          onChange={setPerson1Dob} 
                        />
                      </div>
                    </div>
                     <div>
                      <label className="text-sm font-medium text-gray-600">Person 2's Date of Birth</label>
                       <div className="mt-1">
                        <DateInput 
                           aria-label="Person 2's date of birth"
                           value={person2Dob} 
                           onChange={setPerson2Dob} 
                         />
                       </div>
                    </div>
                </div>
                <button onClick={calculateAgeComparison} className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-3 rounded-lg shadow-md transform hover:scale-105 transition-all">Compare Ages</button>
                {ageComparisonError && <p className="text-red-500 text-center text-sm">{ageComparisonError}</p>}
            </div>
            {ageDifference && (
                <div className="text-center border-t border-gray-200 pt-4 animate-fade-in-up">
                    <p className="text-lg font-semibold text-gray-700">{ageDifference.older} is older by:</p>
                    <p className="text-2xl font-bold text-gray-800">{ageDifference.years}y {ageDifference.months}m {ageDifference.days}d</p>
                    <p className="text-gray-500 mt-1">({ageDifference.totalDays.toLocaleString()} total days)</p>
                </div>
            )}
        </div>
      );
      case 'calendar': return <CalendarView settings={settings} />;
      case 'settings': return <SettingsView settings={settings} setSettings={setSettings} openSections={openSections} onToggleSection={handleToggleSection} />;
      default: return <HomeView />;
    }
  };

  const Footer = () => (
    <footer className="w-full text-center text-gray-400 text-sm py-4">
      © 2025 Your Age. All rights reserved.
    </footer>
  );

  return (
    <div className="bg-gray-50 min-h-screen w-full flex flex-col items-center font-sans text-gray-800 pt-20 pb-4 px-4">
      <Header />
      <main className="w-full max-w-md flex-grow">
        {renderView()}
      </main>
      <Footer />
    </div>
  );
};

export default App;
