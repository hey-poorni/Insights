import React, { useState, useMemo } from 'react';
import { ArrowLeft, Award, Target, BookOpen, AlertTriangle, CheckCircle, Search, Mail, Copy, X } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, Legend } from 'recharts';

interface StudentProfilesProps {
  data: any[];
  passPercentage: number;
  maxMarks: number;
  onBack: () => void;
}

const StudentProfiles: React.FC<StudentProfilesProps> = ({ data, passPercentage, maxMarks, onBack }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Pre-calculate class-wide metrics for comparison
  const { subjects, classAverages, studentsList, mappedStudents } = useMemo(() => {
    if (data.length === 0) return { subjects: [], classAverages: {}, studentsList: [], mappedStudents: [] };

    // Identify subject keys (exclude Name, Roll No, Total, Rank, etc.)
    const rawSubjects = Object.keys(data[0]).filter(k => 
      !['Register Number', 'Student Name', 'name', 'roll_number', 'Total', 'Percentage', 'Rank', 'Status'].includes(k) && 
      typeof data[0][k] === 'number'
    );

    // If 'subject' and 'marks' are present in rows instead of column-per-subject structure:
    let isRowBased = data[0].hasOwnProperty('subject') && data[0].hasOwnProperty('marks');
    let finalSubjects: string[] = [];
    let processedStudents: Record<string, any> = {};
    let averages: Record<string, number> = {};

    if (isRowBased) {
      finalSubjects = Array.from(new Set(data.map(d => d.subject)));
      
      // Compute Class Averages
      finalSubjects.forEach(sub => {
        const subData = data.filter(d => d.subject === sub);
        averages[sub] = subData.length > 0 ? subData.reduce((acc, curr) => acc + curr.marks, 0) / subData.length : 0;
      });

      // Group by student
      data.forEach(row => {
        const studentIdentifier = row.name || row['Student Name'] || row['Register Number'];
        if (!processedStudents[studentIdentifier]) {
          processedStudents[studentIdentifier] = {
            name: studentIdentifier,
            totalMarks: 0,
            subjects: {}
          };
        }
        processedStudents[studentIdentifier].subjects[row.subject] = Number(row.marks);
        processedStudents[studentIdentifier].totalMarks += Number(row.marks);
      });
    } else {
      // Column based structure
      finalSubjects = rawSubjects;
      finalSubjects.forEach(sub => {
        averages[sub] = data.reduce((acc, curr) => acc + (Number(curr[sub]) || 0), 0) / data.length;
      });

      data.forEach(row => {
        const studentIdentifier = row['Student Name'] || row['Register Number'] || row.name;
        if (!processedStudents[studentIdentifier]) {
          processedStudents[studentIdentifier] = {
            name: studentIdentifier,
            totalMarks: 0,
            subjects: {}
          };
        }
        finalSubjects.forEach(sub => {
          const m = Number(row[sub]) || 0;
          processedStudents[studentIdentifier].subjects[sub] = m;
          processedStudents[studentIdentifier].totalMarks += m;
        });
      });
    }

    const studentsArray = Object.values(processedStudents)
      .sort((a, b) => b.totalMarks - a.totalMarks)
      .map((s, index) => ({ ...s, rank: index + 1 }));

    return { 
      subjects: finalSubjects, 
      classAverages: averages, 
      studentsList: studentsArray.map(s => s.name),
      mappedStudents: studentsArray
    };
  }, [data]);

  // Set default
  if (!selectedStudentName && studentsList.length > 0) {
    setSelectedStudentName(studentsList[0]);
  }

  const selectedStudent = mappedStudents.find(s => s.name === selectedStudentName);

  const filteredStudentsList = studentsList.filter(name => 
    name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderStudentProfile = () => {
    if (!selectedStudent) return null;

    // Prepare Radar Data
    const radarData = subjects.map(sub => ({
      subject: sub,
      Student: selectedStudent.subjects[sub] || 0,
      ClassAverage: Number((classAverages[sub] || 0).toFixed(1)),
      fullMark: maxMarks
    }));

    // Prepare Bar Data
    const barData = subjects.map(sub => ({
      subject: sub.length > 10 ? sub.substring(0, 8) + '..' : sub,
      marks: selectedStudent.subjects[sub] || 0,
      isPass: (selectedStudent.subjects[sub] || 0) >= passPercentage
    }));

    // Generate insights
    const totalPossible = maxMarks * subjects.length;
    const percentage = ((selectedStudent.totalMarks / totalPossible) * 100).toFixed(1);
    const failedSubjects = barData.filter(d => !d.isPass);
    const bestSubject = [...barData].sort((a, b) => b.marks - a.marks)[0];
    const worstSubject = [...barData].sort((a, b) => a.marks - b.marks)[0];
    const isHonors = parseFloat(percentage) >= 75;

    const parentReportText = `Dear Parent/Guardian of ${selectedStudent.name},

I am writing to share a brief update on ${selectedStudent.name}'s recent academic performance. Overall, they have achieved a total of ${selectedStudent.totalMarks} marks, bringing their current average to ${percentage}%.

${selectedStudent.name} has shown fantastic aptitude in ${bestSubject.subject}, scoring ${bestSubject.marks} marks. We are very proud of their dedication in this area.

${failedSubjects.length > 0 
  ? `However, we would like to collaborate on providing additional support in ${failedSubjects.map(f => f.subject).join(' and ')}, where they scored below the pass threshold. With a bit more targeted focus, we are absolutely confident they can improve these results.` 
  : `They have successfully passed all of their subjects, which is a great achievement! To push towards the next percentile, we identified ${worstSubject.subject} as the primary area where they can focus their growth in the upcoming term.`}

Please let us know if you would like to schedule a brief meeting to discuss their progress and next steps in more detail.

Best regards,
[Teacher's Name]
[School Name]`;

    const handleCopy = () => {
      navigator.clipboard.writeText(parentReportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="flex-1 overflow-y-auto pr-2 space-y-6">
        {/* Profile Card Header */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-6 items-center md:items-start justify-between">
          <div className="flex items-center gap-6">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              {selectedStudent.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{selectedStudent.name}</h2>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800/30">
                  <Award className="w-4 h-4 mr-1.5" />
                  Class Rank: #{selectedStudent.rank} of {mappedStudents.length}
                </span>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${isHonors ? 'bg-green-50 text-green-700 border-green-100 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30' : 'bg-violet-50 text-violet-700 border-violet-100 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800/30'}`}>
                  <Target className="w-4 h-4 mr-1.5" />
                  {percentage}% Overall
                </span>
                {failedSubjects.length > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-100 dark:border-red-800/30">
                    <AlertTriangle className="w-4 h-4 mr-1.5" />
                    {failedSubjects.length} Subject{failedSubjects.length > 1 ? 's' : ''} Failed
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="text-right flex flex-col items-end">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Marks</p>
            <p className="text-4xl font-black text-gray-900 dark:text-white">{selectedStudent.totalMarks}</p>
            <p className="text-xs text-gray-400 mt-1 mb-4">out of {totalPossible}</p>
            
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 transition-colors"
            >
              <Mail className="w-4 h-4 mr-2" />
              Generate Parent Report
            </button>
          </div>
        </div>

        {/* Actionable Summary Text */}
        <div className={`p-5 rounded-2xl border ${failedSubjects.length > 0 ? 'bg-red-50 border-red-100 dark:bg-red-900/10 dark:border-red-900/30' : isHonors ? 'bg-green-50 border-green-100 dark:bg-green-900/10 dark:border-green-900/30' : 'bg-blue-50 border-blue-100 dark:bg-blue-900/10 dark:border-blue-900/30'}`}>
           <h3 className={`text-sm font-bold mb-2 flex items-center ${failedSubjects.length > 0 ? 'text-red-800 dark:text-red-300' : isHonors ? 'text-green-800 dark:text-green-300' : 'text-blue-800 dark:text-blue-300'}`}>
             <BookOpen className="w-4 h-4 mr-2" />
             Performance Summary
           </h3>
           <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
              Based on the latest reports, {selectedStudent.name} is performing strongly in <strong>{bestSubject.subject}</strong> ({bestSubject.marks} marks). 
              {failedSubjects.length > 0 ? 
                ` However, immediate intervention is specifically required for ${failedSubjects.map(f => f.subject).join(', ')} to exceed the pass threshold of ${passPercentage} marks.` :
                ` They have successfully passed all subjects. Their lowest performing area is ${worstSubject.subject} (${worstSubject.marks} marks), which could be a focus for further growth to reach the next percentile.`
              }
           </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar Chart (Student vs Class Average) */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 self-start">Competency Compass</h3>
            <p className="text-xs text-gray-500 mb-6 self-start">Student vs Class Average across all subjects</p>
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="#374151" opacity={0.3} />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, maxMarks]} tick={false} axisLine={false} />
                  <Radar name="Class Average" dataKey="ClassAverage" stroke="#9ca3af" fill="#9ca3af" fillOpacity={0.2} />
                  <Radar name={selectedStudent.name} dataKey="Student" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.5} />
                  <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bar Chart (Individual marks) */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Subject Grades</h3>
            <p className="text-xs text-gray-500 mb-6">Pass mark baseline: {passPercentage}</p>
            <div className="w-full flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                  <XAxis dataKey="subject" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} angle={-45} textAnchor="end" />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} domain={[0, maxMarks]} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                  />
                  {/* Reference line for pass mark */}
                  <Bar dataKey="marks" radius={[4, 4, 0, 0]}>
                     {barData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={entry.isPass ? '#8b5cf6' : '#ef4444'} />
                     ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Parent Report Modal Overlay */}
        {showReportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 w-full max-w-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 rounded-xl flex items-center justify-center">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                     <h3 className="text-lg font-bold text-gray-900 dark:text-white">Parent Communication Draft</h3>
                     <p className="text-xs text-gray-500 dark:text-gray-400">Auto-generated performance email ready to send</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6 relative">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {parentReportText}
                  </pre>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 transition-colors"
                  >
                    {copied ? <CheckCircle className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                    {copied ? 'Copied to Clipboard!' : 'Copy Draft'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex-shrink-0 transition-colors duration-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Student Profiles</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Detailed 360° view of individual student performance
          </p>
        </div>
        <button
          onClick={onBack}
          className="inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Analysis
        </button>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        {/* Left Sidebar: Search & Roster */}
        <div className="w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col overflow-hidden transition-colors duration-200">
          <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-white dark:bg-gray-800 text-sm dark:text-white"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
            {filteredStudentsList.length > 0 ? (
               filteredStudentsList.map((name) => (
                 <button
                   key={name}
                   onClick={() => setSelectedStudentName(name)}
                   className={`w-full text-left p-3 mb-1 rounded-xl transition-all duration-200 flex items-center gap-3 ${selectedStudentName === name
                     ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-900 dark:text-violet-100 shadow-sm ring-1 ring-violet-200 dark:ring-violet-800'
                     : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                   }`}
                 >
                   <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs ${selectedStudentName === name ? 'bg-violet-200 dark:bg-violet-800 text-violet-700 dark:text-violet-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
                     {name.charAt(0).toUpperCase()}
                   </div>
                   <div className="truncate flex-1">
                     <p className="font-semibold text-sm truncate">{name}</p>
                   </div>
                 </button>
               ))
            ) : (
               <div className="p-6 text-center text-gray-500 text-sm">
                 No students found.
               </div>
            )}
          </div>
        </div>

        {/* Right Main Content */}
        {renderStudentProfile()}
      </div>
    </div>
  );
};

export default StudentProfiles;
