import { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, Loader2, Database, CheckCircle2, Columns, ArrowLeft, Trash2 } from 'lucide-react';
import { classifyColumns, type ColumnClassification } from '../lib/sambanova';

interface DataPreprocessingProps {
  data: any[];
  passPercentage: number;
  maxMarks: number;
  onComplete: (cleanedData: any[]) => void;
  onBack: () => void;
  setData: React.Dispatch<React.SetStateAction<any[]>>;
}

interface ColumnConfig {
  originalName: string;
  cleanName: string;
  type: 'text' | 'number';
  handleMissing: 'drop' | 'zero' | 'mean' | 'mode';
  classification: 'student_name' | 'roll_number' | 'subject' | 'other';
}

export default function DataPreprocessing({ data, onComplete, onBack, setData }: DataPreprocessingProps) {
  const [isProcessing, setIsProcessing] = useState(true);
  const [columnConfigs, setColumnConfigs] = useState<ColumnConfig[]>([]);
  const [stats, setStats] = useState<any>({});
  const [error, setError] = useState<string>('');
  const [columnClassification, setColumnClassification] = useState<ColumnClassification | null>(null);

  useEffect(() => {
    analyzeData();
  }, [data]);

  const analyzeData = async () => {
    try {
      const headers = Object.keys(data[0]);
      // Pass a sample of rows so the fallback logic can verify "isNumeric" properly
      const classification = await classifyColumns(headers, data.slice(0, 10));
      setColumnClassification(classification);

      const configs: ColumnConfig[] = headers.map(col => {
        const cleanName = col;
        const isNumber = data.every(row => !isNaN(row[col]) || row[col] === null || row[col] === '');

        let colClassification: 'student_name' | 'roll_number' | 'subject' | 'other' = 'other';
        if (col === classification.studentName) {
          colClassification = 'student_name';
        } else if (col === classification.rollNumber) {
          colClassification = 'roll_number';
        } else if (classification.subjectColumns.includes(col)) {
          colClassification = 'subject';
        }

        return {
          originalName: col,
          cleanName,
          type: isNumber ? 'number' : 'text',
          handleMissing: isNumber ? 'zero' : 'drop',
          classification: colClassification
        };
      });

      const statistics: any = {};
      configs.forEach(config => {
        const values = data.map(row => row[config.originalName]);
        const missing = values.filter(v => v === null || v === '').length;
        const duplicates = new Set(values).size !== values.length;

        statistics[config.originalName] = {
          missing,
          duplicates,
          total: data.length
        };

        if (config.type === 'number') {
          const numbers = values.filter(v => !isNaN(v) && v !== null && v !== '').map(Number);
          statistics[config.originalName].mean = numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
          
          // Calculate mode
          const counts = numbers.reduce((acc: any, val) => {
            acc[val] = (acc[val] || 0) + 1;
            return acc;
          }, {});
          const mode = Object.entries(counts).reduce((a: any, b: any) => b[1] > a[1] ? b : a, [0, 0])[0];
          statistics[config.originalName].mode = Number(mode);
        } else {
          // Mode for text columns
          const textValues = values.filter(v => v !== null && v !== '');
          const counts = textValues.reduce((acc: any, val) => {
            acc[val] = (acc[val] || 0) + 1;
            return acc;
          }, {});
          const mode = Object.entries(counts).reduce((a: any, b: any) => b[1] > a[1] ? b : a, ['', 0])[0];
          statistics[config.originalName].mode = mode;
        }
      });

      setColumnConfigs(configs);
      setStats(statistics);
      setIsProcessing(false);
    } catch (err) {
      setError('Error analyzing data structure');
      setIsProcessing(false);
    }
  };

  const handleConfigChange = (index: number, field: keyof ColumnConfig, value: string) => {
    const newConfigs = [...columnConfigs];
    newConfigs[index] = { ...newConfigs[index], [field]: value };
    setColumnConfigs(newConfigs);
  };

  const handleDeleteColumn = (columnName: string) => {
    const config = columnConfigs.find(c => c.originalName === columnName);
    if (config?.classification === 'student_name' || config?.classification === 'roll_number') {
      setError('Cannot delete required columns (Student Name and Roll Number)');
      return;
    }

    setColumnConfigs(prev => prev.filter(config => config.originalName !== columnName));

    setStats((prev: any) => {
      const newStats = { ...prev };
      delete newStats[columnName];
      return newStats;
    });

    const newData = data.map(row => {
      const newRow = { ...row };
      delete newRow[columnName];
      return newRow;
    });

    setData(newData);
  };

  const cleanData = () => {
    setIsProcessing(true);
    try {
      let processed = [...data];

      processed = processed.map(row => {
        const newRow: any = {};
        columnConfigs.forEach(config => {
          let value = row[config.originalName];

          if (value === null || value === '') {
            if (config.handleMissing === 'zero') {
              value = 0;
            } else if (config.handleMissing === 'mean' && stats[config.originalName]?.mean !== undefined) {
              value = stats[config.originalName].mean;
            } else if (config.handleMissing === 'mode') {
              // Note: stats[config.originalName].mode should be pre-calculated in analyzeData
              value = stats[config.originalName]?.mode || 0;
            }
          }

          if (config.type === 'number' && value !== null) {
            value = Number(value);
          }

          newRow[config.cleanName] = value;
        });
        return newRow;
      });

      const seen = new Set();
      processed = processed.filter(row => {
        const key = JSON.stringify(row);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      const transformedData: any[] = [];
      processed.forEach(row => {
        const studentName = columnConfigs.find(c => c.classification === 'student_name')?.cleanName;
        const rollNumber = columnConfigs.find(c => c.classification === 'roll_number')?.cleanName;
        const subjectColumns = columnConfigs.filter(c => c.classification === 'subject').map(c => c.cleanName);

        subjectColumns.forEach(subject => {
          transformedData.push({
            name: row[studentName || ''],
            roll_number: row[rollNumber || ''],
            subject: subject,
            marks: row[subject]
          });
        });
      });

      onComplete(transformedData);
    } catch (err) {
      setError('Error processing data');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-violet-600 mb-4" />
        <p className="text-gray-600 font-medium">Analyzing data structure...</p>
        <p className="text-gray-400 text-sm mt-1">This may take a moment</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Data Studio</h2>
          <p className="text-gray-500 dark:text-gray-400">Review and clean your dataset before analysis.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 transition-colors duration-200 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 transition-colors duration-200">
            <Columns className="h-4 w-4 text-violet-500 dark:text-violet-400" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{columnConfigs.length} Columns</span>
          </div>
          <div className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 transition-colors duration-200">
            <Database className="h-4 w-4 text-violet-500 dark:text-violet-400" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{data.length} Rows</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors duration-200">
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border-b border-red-100 dark:border-red-900/30 flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400" />
            <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
          </div>
        )}

        {columnClassification && (
          <div className="px-6 py-4 bg-violet-50/50 dark:bg-violet-900/10 border-b border-violet-100 dark:border-violet-900/20">
            <div className="flex items-center gap-2 text-violet-800 dark:text-violet-300 font-medium mb-1">
              <CheckCircle2 className="h-4 w-4" />
              AI Auto-Classification Active
            </div>
            <p className="text-sm text-violet-600/80 dark:text-violet-400/80">{columnClassification.message}</p>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/4">
                  Column Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/6">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/6">
                  Missing Values
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/6">
                  Classification
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/4">
                  Statistics
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {columnConfigs.map((config, index) => (
                <tr key={config.originalName} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center mr-3 text-gray-500 dark:text-gray-400 font-bold text-xs">
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{config.originalName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={config.type}
                      onChange={(e) => {
                        const newType = e.target.value as 'text' | 'number';
                        handleConfigChange(index, 'type', newType);
                        handleConfigChange(index, 'handleMissing', newType === 'text' ? 'drop' : 'zero');
                      }}
                      className="block w-full rounded-lg border-gray-200 dark:border-gray-600 text-sm focus:border-violet-500 focus:ring-violet-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200"
                    >
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={config.handleMissing}
                      onChange={(e) => handleConfigChange(index, 'handleMissing', e.target.value as 'drop' | 'zero' | 'mean' | 'mode')}
                      className="block w-full rounded-lg border-gray-200 dark:border-gray-600 text-sm focus:border-violet-500 focus:ring-violet-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200"
                    >
                      {config.type === 'text' ? (
                        <option value="drop">Drop Rows</option>
                      ) : (
                        <>
                          <option value="zero">Fill with 0</option>
                          <option value="mean">Fill with Mean</option>
                          <option value="mode">Fill with Mode</option>
                        </>
                      )}
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${config.classification === 'subject' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                      config.classification === 'student_name' ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-800 dark:text-violet-300' :
                        config.classification === 'roll_number' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                          'bg-gray-100 dark:bg-gray-700/50 text-gray-800 dark:text-gray-300'
                      }`}>
                      {config.classification.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex flex-col gap-1">
                      <span>{stats[config.originalName]?.missing} missing</span>
                      {config.type === 'number' && <span className="text-xs text-gray-400 dark:text-gray-500">Mean: {stats[config.originalName]?.mean?.toFixed(2)}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleDeleteColumn(config.originalName)}
                      disabled={config.classification === 'student_name' || config.classification === 'roll_number'}
                      className={`p-2 rounded-lg transition-colors ${config.classification === 'student_name' || config.classification === 'roll_number'
                        ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                        : 'text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
                        }`}
                      title="Delete column"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm sticky bottom-4 z-10 transition-colors duration-200">
        <button
          onClick={cleanData}
          className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-bold rounded-xl shadow-lg text-white bg-violet-600 hover:bg-violet-700 hover:shadow-violet-200 transition-all transform hover:-translate-y-0.5"
        >
          Process & Analyze Data
          <ArrowRight className="ml-2 h-4 w-4" />
        </button>
      </div>
    </div>
  );
}