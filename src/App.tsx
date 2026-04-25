import React, { useState } from 'react';
import { FileUp, AlertCircle, FileCheck, X, ArrowRight, Save, FileQuestion, Percent, Award, Upload, TrendingUp } from 'lucide-react';
import * as XLSX from 'xlsx';
import DataPreprocessing from './components/DataPreprocessing';
import SubjectAnalysis from './components/SubjectAnalysis';
import AIInsights from './components/AIInsights';
import Sidebar from './components/Sidebar';
import RetestList from './components/RetestList';
import StudentProfiles from './components/StudentProfiles';
import LandingPage from './components/LandingPage';
import CompareResults from './components/CompareResults';

interface StudentData {
  [key: string]: any;
}

const sampleData = [
  {
    "Register Number": "NEC001",
    "Student Name": "Amanda Hall",
    "English": 49,
    "Maths": 75,
    "Physics": 84,
    "Chemistry": 46,
    "Computer Science": 47
  },
  {
    "Register Number": "NEC002",
    "Student Name": "Andrew Ritter",
    "English": 52,
    "Maths": 68,
    "Physics": 51,
    "Chemistry": 76,
    "Computer Science": 82
  },
  {
    "Register Number": "NEC003",
    "Student Name": "Jason Martin",
    "English": 38,
    "Maths": 75,
    "Physics": 89,
    "Chemistry": 98,
    "Computer Science": 81
  },
  {
    "Register Number": "NEC004",
    "Student Name": "Jose Parker",
    "English": 38,
    "Maths": 44,
    "Physics": 68,
    "Chemistry": 46,
    "Computer Science": 85
  },
  {
    "Register Number": "NEC005",
    "Student Name": "Andre Morton",
    "English": 70,
    "Maths": 79,
    "Physics": 76,
    "Chemistry": 86,
    "Computer Science": 46
  },
  {
    "Register Number": "NEC006",
    "Student Name": "Alexandra White",
    "English": 70,
    "Maths": 55,
    "Physics": 67,
    "Chemistry": 41,
    "Computer Science": 66
  },
  {
    "Register Number": "NEC007",
    "Student Name": "Natasha Brandt",
    "English": 46,
    "Maths": 48,
    "Physics": 79,
    "Chemistry": 41,
    "Computer Science": 62
  },
  {
    "Register Number": "NEC008",
    "Student Name": "Mark King",
    "English": 68,
    "Maths": 54,
    "Physics": 66,
    "Chemistry": 91,
    "Computer Science": 70
  },
  {
    "Register Number": "NEC009",
    "Student Name": "Michael Merritt",
    "English": 45,
    "Maths": 61,
    "Physics": 51,
    "Chemistry": 55,
    "Computer Science": 49
  },
  {
    "Register Number": "NEC010",
    "Student Name": "Mariah Hernandez",
    "English": 40,
    "Maths": 41,
    "Physics": 67,
    "Chemistry": 63,
    "Computer Science": 65
  },
  {
    "Register Number": "NEC011",
    "Student Name": "Dylan Herrera",
    "English": 47,
    "Maths": 35,
    "Physics": 74,
    "Chemistry": 98,
    "Computer Science": 41
  },
  {
    "Register Number": "NEC012",
    "Student Name": "Richard Simmons",
    "English": 55,
    "Maths": 91,
    "Physics": 85,
    "Chemistry": 96,
    "Computer Science": 95
  },
  {
    "Register Number": "NEC013",
    "Student Name": "Nicole Goodman",
    "English": 44,
    "Maths": 54,
    "Physics": 73,
    "Chemistry": 84,
    "Computer Science": 92
  },
  {
    "Register Number": "NEC014",
    "Student Name": "Patrick Khan",
    "English": 83,
    "Maths": 51,
    "Physics": 82,
    "Chemistry": 70,
    "Computer Science": 93
  },
  {
    "Register Number": "NEC015",
    "Student Name": "Timothy Cox",
    "English": 64,
    "Maths": 80,
    "Physics": 88,
    "Chemistry": 35,
    "Computer Science": 89
  },
  {
    "Register Number": "NEC016",
    "Student Name": "Joanna Williams",
    "English": 43,
    "Maths": 87,
    "Physics": 93,
    "Chemistry": 92,
    "Computer Science": 45
  },
  {
    "Register Number": "NEC017",
    "Student Name": "Brenda Steele",
    "English": 85,
    "Maths": 87,
    "Physics": 96,
    "Chemistry": 93,
    "Computer Science": 70
  },
  {
    "Register Number": "NEC018",
    "Student Name": "Sarah Tucker",
    "English": 66,
    "Maths": 66,
    "Physics": 66,
    "Chemistry": 64,
    "Computer Science": 99
  },
  {
    "Register Number": "NEC019",
    "Student Name": "Stephanie Madden",
    "English": 63,
    "Maths": 39,
    "Physics": 94,
    "Chemistry": 83,
    "Computer Science": 90
  },
  {
    "Register Number": "NEC020",
    "Student Name": "Susan Mcmillan",
    "English": 41,
    "Maths": 79,
    "Physics": 76,
    "Chemistry": 51,
    "Computer Science": 93
  },
  {
    "Register Number": "NEC021",
    "Student Name": "Vicki Walker",
    "English": 43,
    "Maths": 59,
    "Physics": 68,
    "Chemistry": 47,
    "Computer Science": 89
  },
  {
    "Register Number": "NEC022",
    "Student Name": "Kelly Hernandez",
    "English": 36,
    "Maths": 70,
    "Physics": 59,
    "Chemistry": 54,
    "Computer Science": 95
  },
  {
    "Register Number": "NEC023",
    "Student Name": "Natalie Meyer",
    "English": 72,
    "Maths": 38,
    "Physics": 65,
    "Chemistry": 85,
    "Computer Science": 90
  },
  {
    "Register Number": "NEC024",
    "Student Name": "Cheryl Robinson",
    "English": 68,
    "Maths": 39,
    "Physics": 46,
    "Chemistry": 97,
    "Computer Science": 77
  },
  {
    "Register Number": "NEC025",
    "Student Name": "Eric Perry",
    "English": 73,
    "Maths": 90,
    "Physics": 74,
    "Chemistry": 64,
    "Computer Science": 41
  },
  {
    "Register Number": "NEC026",
    "Student Name": "David Mata",
    "English": 55,
    "Maths": 67,
    "Physics": 77,
    "Chemistry": 91,
    "Computer Science": 99
  },
  {
    "Register Number": "NEC027",
    "Student Name": "Jaclyn Roach",
    "English": 49,
    "Maths": 81,
    "Physics": 67,
    "Chemistry": 76,
    "Computer Science": 48
  },
  {
    "Register Number": "NEC028",
    "Student Name": "Antonio Torres",
    "English": 65,
    "Maths": 50,
    "Physics": 50,
    "Chemistry": 90,
    "Computer Science": 63
  },
  {
    "Register Number": "NEC029",
    "Student Name": "Ashley Kennedy",
    "English": 51,
    "Maths": 76,
    "Physics": 70,
    "Chemistry": 56,
    "Computer Science": 58
  },
  {
    "Register Number": "NEC030",
    "Student Name": "Joyce Vazquez",
    "English": 89,
    "Maths": 88,
    "Physics": 64,
    "Chemistry": 98,
    "Computer Science": 35
  },
  {
    "Register Number": "NEC031",
    "Student Name": "Dawn Burnett",
    "English": 82,
    "Maths": 35,
    "Physics": 51,
    "Chemistry": 93,
    "Computer Science": 53
  },
  {
    "Register Number": "NEC032",
    "Student Name": "Matthew Barrett",
    "English": 63,
    "Maths": 76,
    "Physics": 51,
    "Chemistry": 55,
    "Computer Science": 88
  },
  {
    "Register Number": "NEC033",
    "Student Name": "Elizabeth Pace",
    "English": 63,
    "Maths": 100,
    "Physics": 95,
    "Chemistry": 89,
    "Computer Science": 74
  },
  {
    "Register Number": "NEC034",
    "Student Name": "Brian Thompson",
    "English": 43,
    "Maths": 100,
    "Physics": 41,
    "Chemistry": 84,
    "Computer Science": 55
  },
  {
    "Register Number": "NEC035",
    "Student Name": "Andrea Martinez",
    "English": 65,
    "Maths": 63,
    "Physics": 86,
    "Chemistry": 80,
    "Computer Science": 89
  },
  {
    "Register Number": "NEC036",
    "Student Name": "Christine Stone DDS",
    "English": 95,
    "Maths": 66,
    "Physics": 54,
    "Chemistry": 70,
    "Computer Science": 62
  },
  {
    "Register Number": "NEC037",
    "Student Name": "Raven Nelson",
    "English": 47,
    "Maths": 59,
    "Physics": 88,
    "Chemistry": 64,
    "Computer Science": 49
  },
  {
    "Register Number": "NEC038",
    "Student Name": "Cynthia Adams DDS",
    "English": 87,
    "Maths": 53,
    "Physics": 73,
    "Chemistry": 52,
    "Computer Science": 63
  },
  {
    "Register Number": "NEC039",
    "Student Name": "Michael Johnson PhD",
    "English": 86,
    "Maths": 57,
    "Physics": 61,
    "Chemistry": 39,
    "Computer Science": 73
  },
  {
    "Register Number": "NEC040",
    "Student Name": "Jonathan Harris",
    "English": 59,
    "Maths": 93,
    "Physics": 65,
    "Chemistry": 76,
    "Computer Science": 76
  },
  {
    "Register Number": "NEC041",
    "Student Name": "Scott Werner",
    "English": 70,
    "Maths": 99,
    "Physics": 87,
    "Chemistry": 81,
    "Computer Science": 57
  },
  {
    "Register Number": "NEC042",
    "Student Name": "Annette Lee",
    "English": 47,
    "Maths": 92,
    "Physics": 64,
    "Chemistry": 96,
    "Computer Science": 80
  },
  {
    "Register Number": "NEC043",
    "Student Name": "Kristen Holt",
    "English": 56,
    "Maths": 65,
    "Physics": 64,
    "Chemistry": 44,
    "Computer Science": 37
  },
  {
    "Register Number": "NEC044",
    "Student Name": "Brian Dunn",
    "English": 86,
    "Maths": 65,
    "Physics": 63,
    "Chemistry": 46,
    "Computer Science": 86
  },
  {
    "Register Number": "NEC045",
    "Student Name": "Sabrina Vazquez",
    "English": 84,
    "Maths": 52,
    "Physics": 42,
    "Chemistry": 93,
    "Computer Science": 37
  },
  {
    "Register Number": "NEC046",
    "Student Name": "Kyle Rodriguez",
    "English": 97,
    "Maths": 62,
    "Physics": 50,
    "Chemistry": 48,
    "Computer Science": 46
  },
  {
    "Register Number": "NEC047",
    "Student Name": "Rose Curtis",
    "English": 42,
    "Maths": 94,
    "Physics": 99,
    "Chemistry": 63,
    "Computer Science": 86
  },
  {
    "Register Number": "NEC048",
    "Student Name": "Kathy King",
    "English": 96,
    "Maths": 84,
    "Physics": 90,
    "Chemistry": 49,
    "Computer Science": 63
  },
  {
    "Register Number": "NEC049",
    "Student Name": "Matthew Ware",
    "English": 45,
    "Maths": 80,
    "Physics": 64,
    "Chemistry": 98,
    "Computer Science": 49
  },
  {
    "Register Number": "NEC050",
    "Student Name": "Robert Gilmore",
    "English": 86,
    "Maths": 97,
    "Physics": 95,
    "Chemistry": 84,
    "Computer Science": 53
  }
];

function App() {
  // State
  const [step, setStep] = useState<'landing' | 'upload' | 'preprocess' | 'analysis' | 'insights' | 'retest' | 'profiles' | 'compare'>('landing');

  // Data State
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<StudentData[]>([]);
  const [cleanedData, setCleanedData] = useState<StudentData[]>([]);
  const [historicalData, setHistoricalData] = useState<StudentData[]>([]);

  // Config State
  const [passPercentage, setPassPercentage] = useState<string>('');
  const [maxMarks, setMaxMarks] = useState<string>('');

  // UI State
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [usingSampleData, setUsingSampleData] = useState(false);

  const canNavigate = {
    upload: true,
    preprocess: data.length > 0 && !!passPercentage && !!maxMarks,
    analysis: cleanedData.length > 0,
    insights: cleanedData.length > 0,
    retest: cleanedData.length > 0,
    profiles: cleanedData.length > 0,
    compare: cleanedData.length > 0 && historicalData.length > 0
  };

  const allowedTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ];

  const processFile = async (file: File): Promise<StudentData[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const rawData = new Uint8Array(arrayBuffer);
          const workbook = XLSX.read(rawData, { type: 'array' });

          // Read ALL sheets from the workbook
          const allSheetData: StudentData[][] = workbook.SheetNames.map(name => {
            const sheet = workbook.Sheets[name];
            return XLSX.utils.sheet_to_json(sheet) as StudentData[];
          }).filter(sheetData => sheetData.length > 0);

          if (allSheetData.length === 0) {
            resolve([]);
            return;
          }

          // If only one sheet, return it directly
          if (allSheetData.length === 1) {
            resolve(allSheetData[0]);
            return;
          }

          // Multiple sheets: find common key columns and merge
          // Common keys are columns whose header appears in ALL sheets (e.g. Regno, Student's Name)
          const headerSets = allSheetData.map(sheetData => new Set(Object.keys(sheetData[0])));
          const commonKeys: string[] = [...headerSets[0]].filter(key =>
            headerSets.every(set => set.has(key))
          );

          if (commonKeys.length === 0) {
            // No common columns found — just return the first sheet
            console.warn('No common columns found across sheets; using first sheet only.');
            resolve(allSheetData[0]);
            return;
          }

          // Build a composite key from common columns for each row
          const buildKey = (row: StudentData) =>
            commonKeys.map(k => String(row[k] ?? '').trim().toLowerCase()).join('|||');

          // Start with the first sheet as base, then merge in additional sheets
          const mergedMap = new Map<string, StudentData>();
          allSheetData[0].forEach(row => {
            mergedMap.set(buildKey(row), { ...row });
          });

          for (let i = 1; i < allSheetData.length; i++) {
            allSheetData[i].forEach(row => {
              const key = buildKey(row);
              const existing = mergedMap.get(key);
              if (existing) {
                // Merge non-common columns from this sheet into the existing row
                Object.keys(row).forEach(col => {
                  if (!commonKeys.includes(col)) {
                    existing[col] = row[col];
                  }
                });
              } else {
                // Student only in this sheet — add them with all their data
                mergedMap.set(key, { ...row });
              }
            });
          }

          resolve(Array.from(mergedMap.values()));
        } catch (error) {
          reject(error);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    setError('');
    setUsingSampleData(false);

    if (selectedFile) {
      if (allowedTypes.includes(selectedFile.type)) {
        setFile(selectedFile);
        setIsProcessing(true);
        try {
          const processedData = await processFile(selectedFile);
          if (processedData.length === 0) throw new Error('No data found in file');
          setData(processedData);
          // Do NOT auto-advance, let user confirm
        } catch (err: any) {
          setError('Error processing file. Please ensure it contains valid data.');
          setFile(null);
        } finally {
          setIsProcessing(false);
        }
      } else {
        setError('Invalid file type. Please upload .xlsx or .csv');
      }
    }
  };

  const handleHistoricalFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (allowedTypes.includes(selectedFile.type)) {
        setIsProcessing(true);
        try {
          const processedData = await processFile(selectedFile);
          if (processedData.length === 0) throw new Error('No data found in file');
          setHistoricalData(processedData);
        } catch (err: any) {
          setError('Error processing historical file. Please ensure it contains valid data.');
        } finally {
          setIsProcessing(false);
        }
      } else {
        setError('Invalid file type for historical data.');
      }
    }
  };

  const handleUseSampleData = () => {
    setData(sampleData);
    setFile(null);
    setUsingSampleData(true);
    setPassPercentage('50');
    setMaxMarks('100');
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to start a new project? All current progress will be lost.')) {
      setStep('upload');
      setFile(null);
      setData([]);
      setCleanedData([]);
      setPassPercentage('');
      setMaxMarks('');
      setUsingSampleData(false);
    }
  };

  const renderContent = () => {
    switch (step) {
      case 'landing':
        return <LandingPage onGetStarted={() => setStep('upload')} />;

      case 'upload':
        return (
          <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="text-left mb-8">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Project Setup</h2>
              <p className="text-gray-500 dark:text-gray-400 mt-2">Configure your analysis parameters and upload your dataset(s) to get started.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Configuration */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-full">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                    <Award className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    Grading Configuration
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Maximum Marks (per subject)</label>
                      <input
                        type="number"
                        value={maxMarks}
                        onChange={(e) => setMaxMarks(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 dark:text-white"
                        placeholder="e.g. 100"
                        min="1"
                      />
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Total marks allocated for each subject</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pass Percentage</label>
                      <input
                        type="number"
                        value={passPercentage}
                        onChange={(e) => setPassPercentage(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 dark:text-white"
                        placeholder="e.g. 50"
                        min="1"
                        max="100"
                      />
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Minimum score required to pass</p>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                    <button
                      onClick={handleUseSampleData}
                      className="w-full py-3 px-4 bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 rounded-xl text-sm font-medium hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors flex items-center justify-center gap-2"
                    >
                      <FileQuestion className="h-4 w-4" />
                      Try with Sample Data
                    </button>
                    <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">Perfect for exploring the dashboard</p>
                  </div>
                </div>
              </div>

              {/* Right Column: Upload */}
              <div className="lg:col-span-8">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-full flex flex-col items-center justify-center text-center relative overflow-hidden">

                  {!data.length ? (
                    <div className="w-full max-w-md mx-auto z-10">
                      <div className="mb-8 relative">
                        <div className="absolute inset-0 bg-violet-100 dark:bg-violet-900/40 rounded-full blur-2xl opacity-50 animate-pulse"></div>
                        <div className="relative w-24 h-24 bg-gradient-to-br from-violet-100 to-violet-50 dark:from-violet-900 dark:to-violet-800 rounded-full flex items-center justify-center mx-auto border-4 border-white dark:border-gray-700 shadow-xl">
                          <Upload className="h-10 w-10 text-violet-600 dark:text-violet-300" />
                        </div>
                      </div>

                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Upload Result File</h3>
                      <p className="text-gray-500 dark:text-gray-400 mb-8">
                        Drag and drop your spreadsheet here, or click the button below to browse.
                        Supported formats: <span className="font-semibold text-gray-700 dark:text-gray-300">.xlsx, .csv</span>
                      </p>

                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".xlsx,.csv"
                      />
                      <label
                        htmlFor="file-upload"
                        className="inline-flex items-center gap-2 px-8 py-4 bg-violet-600 text-white rounded-xl font-semibold hover:bg-violet-700 transition-all cursor-pointer shadow-lg shadow-violet-200 hover:shadow-violet-300 transform hover:-translate-y-1"
                      >
                        <FileUp className="h-5 w-5" />
                        Browse Files
                      </label>

                      {error && (
                        <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl flex items-center gap-2 text-left border border-red-100 dark:border-red-900/30">
                          <AlertCircle className="h-5 w-5 flex-shrink-0" />
                          {error}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full max-w-lg mx-auto animate-in scale-95 duration-200 z-10">
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-2xl p-8 border border-green-100 dark:border-green-900/30 mb-8 shadow-sm">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FileCheck className="h-8 w-8 text-green-600 dark:text-green-400" />
                        </div>
                        <h3 className="text-xl font-bold text-green-900 dark:text-green-300 mb-1">Upload Successful</h3>
                        <p className="text-green-700 dark:text-green-400 font-medium mb-1">{file ? file.name : 'Sample Data Loaded'}</p>
                        <p className="text-green-600/80 dark:text-green-400/60 text-sm">{data.length} records found</p>

                        {!file && <p className="text-xs text-green-600/60 dark:text-green-400/40 mt-4 uppercase tracking-widest font-semibold">Demo Mode</p>}
                      </div>

                      {/* Optional Historical Data Upload */}
                      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-dashed border-gray-300 dark:border-gray-600 mb-8 w-full transition-all">
                         <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-2 flex items-center justify-center gap-2">
                            <TrendingUp className="h-4 w-4 text-violet-600" />
                            Track Historical Trends (Optional)
                         </h4>
                         {historicalData.length > 0 ? (
                           <div className="flex items-center justify-center gap-2 text-green-600 font-medium text-sm">
                             <FileCheck className="h-4 w-4" />
                             Historical dataset loaded ({historicalData.length} records)
                           </div>
                         ) : (
                           <>
                             <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 px-4">Upload a previous term's file to unlock growth comparison algorithms inside AI Insights.</p>
                             <input
                               type="file"
                               id="historical-upload"
                               className="hidden"
                               onChange={handleHistoricalFileChange}
                               accept=".xlsx,.csv"
                             />
                             <label
                               htmlFor="historical-upload"
                               className="inline-flex items-center justify-center gap-2 px-6 py-2 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 rounded-xl font-medium hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all cursor-pointer text-sm"
                             >
                               <FileUp className="h-4 w-4" />
                               Upload Previous Term
                             </label>
                           </>
                         )}
                      </div>

                      <button
                        onClick={() => {
                          if (passPercentage && maxMarks) {
                            setStep('preprocess');
                          } else {
                            setError('Please fill in Max Marks and Pass Percentage');
                          }
                        }}
                        disabled={!passPercentage || !maxMarks}
                        className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all
                          ${passPercentage && maxMarks
                            ? 'bg-violet-600 text-white hover:bg-violet-700 hover:shadow-violet-200 transform hover:-translate-y-0.5'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                      >
                        Proceed to Data Studio
                        <ArrowRight className="h-5 w-5" />
                      </button>

                      {(!passPercentage || !maxMarks) && (
                        <p className="text-red-500 text-sm mt-3 font-medium animate-pulse">
                          * Please configure grading settings on the left
                        </p>
                      )}
                    </div>
                  )}

                  {/* Decorative background elements */}
                  <div className="absolute top-0 right-0 -mar-16 -mt-16 w-64 h-64 bg-violet-50 dark:bg-violet-900/10 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
                  <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-blue-50 dark:bg-blue-900/10 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'preprocess':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <DataPreprocessing
              data={data}
              passPercentage={Number(passPercentage)}
              maxMarks={Number(maxMarks)}
              onComplete={(processed) => {
                setCleanedData(processed);
                setStep('analysis');
              }}
              onBack={() => setStep('upload')}
              setData={setData}
            />
          </div>
        );

      case 'analysis':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <SubjectAnalysis
              data={cleanedData}
              passPercentage={Number(passPercentage)}
              onNext={() => setStep('insights')}
              onBack={() => setStep('preprocess')}
              onRetest={() => setStep('retest')}
            />
          </div>
        );

      case 'insights':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <AIInsights
              data={cleanedData}
              historicalData={historicalData}
              passPercentage={Number(passPercentage)}
              onBack={() => setStep('analysis')}
            />
          </div>
        );

      case 'retest':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <RetestList
              data={cleanedData}
              passPercentage={Number(passPercentage)}
              onBack={() => setStep('analysis')}
            />
          </div>
        );

      case 'profiles':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <StudentProfiles
              data={cleanedData}
              passPercentage={Number(passPercentage)}
              maxMarks={Number(maxMarks)}
              onBack={() => setStep('analysis')}
            />
          </div>
        );

      case 'compare':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <CompareResults
              data={cleanedData}
              historicalData={historicalData}
              passPercentage={Number(passPercentage)}
              onBack={() => setStep('analysis')}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex bg-gray-50 dark:bg-gray-900 min-h-screen font-sans transition-colors duration-200">
      {step !== 'landing' && (
        <Sidebar
          currentStep={step as any}
          onNavigate={(s) => setStep(s)}
          canNavigate={canNavigate}
          hasHistoricalData={historicalData.length > 0}
          onReset={handleReset}
        />
      )}

      <main className={`flex-1 ${step !== 'landing' ? 'ml-72' : ''} ${step !== 'landing' ? 'p-8' : ''} overflow-y-auto min-h-screen`}>
        <div className={step !== 'landing' ? "max-w-7xl mx-auto pb-10" : "w-full"}>
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default App;