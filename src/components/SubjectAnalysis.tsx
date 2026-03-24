import React, { useState, useRef, useEffect } from 'react';
import { ArrowRight, Download, Loader2, BookOpen, GraduationCap, TrendingUp, AlertTriangle, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import jsPDF from 'jspdf';

import JSZip from 'jszip';
import XLSX from 'xlsx-js-style';

interface SubjectAnalysisProps {
  data: any[];
  passPercentage: number;
  onNext: () => void;
  onBack: () => void;
  onRetest: () => void;
}

interface SubjectStats {
  subject: string;
  average: number;
  highest: number;
  lowest: number;
  failureCount: number;
  passRate: number;
  distribution: any[];
  studentRankings: {
    name: string;
    marks: number;
    rank: number;
  }[];
  subjectDistribution: { name: string; value: number; fill: string }[];
}

const SubjectAnalysis: React.FC<SubjectAnalysisProps> = ({ data, passPercentage, onNext, onBack, onRetest }) => {
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const calculateSubjectStats = (): SubjectStats[] => {
    const subjects = new Set(data.map(row => row.subject));

    return Array.from(subjects).map(subject => {
      const subjectData = data.filter(row => row.subject === subject);
      const marks = subjectData.map(row => Number(row.marks));

      const average = marks.reduce((a, b) => a + b, 0) / marks.length;
      const highest = Math.max(...marks);
      const lowest = Math.min(...marks);
      const failureCount = marks.filter(mark => mark < passPercentage).length;
      const passRate = ((marks.length - failureCount) / marks.length) * 100;

      const distribution = Array.from({ length: 10 }, (_, i) => ({
        range: `${i * 10}-${(i + 1) * 10}`,
        count: marks.filter(mark => mark >= i * 10 && mark < (i + 1) * 10).length
      }));

      const studentRankings = subjectData
        .map(row => ({
          name: row.name,
          marks: Number(row.marks)
        }))
        .sort((a, b) => b.marks - a.marks)
        .map((student, index) => ({
          ...student,
          rank: index + 1
        }));

      const distinctionCount = marks.filter(m => m >= 75).length;
      const averageCount = marks.filter(m => m >= 60 && m < 75).length;
      const passCount = marks.filter(m => m >= passPercentage && m < 60).length;
      const failCount = marks.filter(m => m < passPercentage).length;

      const subjectDistribution = [
        { name: 'Distinction', value: distinctionCount, fill: '#10B981' },
        { name: 'Average', value: averageCount, fill: '#FBBF24' },
        { name: 'Pass', value: passCount, fill: '#6366F1' },
        { name: 'Fail', value: failCount, fill: '#EF4444' }
      ].filter(item => item.value > 0);

      return {
        subject,
        average,
        highest,
        lowest,
        failureCount,
        passRate,
        distribution,
        studentRankings,
        subjectDistribution
      };
    });
  };

  const subjectStats = calculateSubjectStats();

  useEffect(() => {
    if (subjectStats.length > 0 && !selectedSubject) {
      setSelectedSubject(subjectStats[0].subject);
    }
  }, [subjectStats, selectedSubject]);

  const activeStats = subjectStats.find(s => s.subject === selectedSubject) || subjectStats[0];

  const generateExcelReport = async (stats: SubjectStats[]): Promise<Blob> => {
    const workbook = XLSX.utils.book_new();

    const unifiedData = stats.reduce((acc: any[], subject) => {
      subject.studentRankings.forEach(student => {
        const existingStudent = acc.find(s => s['Student Name'] === student.name);
        if (existingStudent) {
          existingStudent[subject.subject] = student.marks;
        } else {
          acc.push({
            'Student Name': student.name,
            [subject.subject]: student.marks
          });
        }
      });
      return acc;
    }, []);

    const subjectFailures = stats.map(subject => ({
      subject: subject.subject,
      failures: subject.failureCount,
      passPercentage: ((1 - subject.failureCount / subject.studentRankings.length) * 100).toFixed(2)
    }));

    const totalStudents = unifiedData.length;
    const overallFailures = subjectFailures.reduce((sum, subject) => sum + subject.failures, 0);
    const overallPassPercentage = (100 - (overallFailures / (totalStudents * stats.length) * 100)).toFixed(2);

    const headers = ['Student Name', ...stats.map(s => s.subject)];
    const wsData = [
      ['Combined Subject Analysis'],
      [],
      headers,
      ...unifiedData.map(student => headers.map(header => student[header] || '')),
      [],
      ['Summary Statistics'],
      ['Number of Failures per Subject', ...subjectFailures.map(s => s.failures)],
      ['Pass Percentage per Subject (%)', ...subjectFailures.map(s => s.passPercentage)],
      ['Overall Pass Percentage (%)', overallPassPercentage]
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = headers.map(() => ({ wch: 15 }));
    ws['!cols'][0] = { wch: 30 };

    // Iterate over student data to apply conditional formatting
    for (let i = 0; i < unifiedData.length; ++i) {
      const R = i + 3; // Data starts at row 3 (0-indexed)
      const studentData = unifiedData[i];

      // Highlight failing subjects
      stats.forEach((subject, index) => {
        if (studentData[subject.subject] < passPercentage) {
          const C = index + 1; // +1 because first column is student name
          const cellRef = XLSX.utils.encode_cell({ r: R, c: C });

          if (!ws[cellRef]) ws[cellRef] = { v: '', t: 's' };

          ws[cellRef].s = {
            fill: { patternType: 'solid', fgColor: { rgb: 'FFFF9999' }, bgColor: { rgb: 'FFFF9999' } }, // Light red background
            font: { color: { rgb: 'FF990000' }, bold: true } // Dark red text
          };
        }
      });
    }

    XLSX.utils.book_append_sheet(workbook, ws, 'Subject Analysis');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', bookSST: false, type: 'array', cellStyles: true, compression: true });
    return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };

  const generatePDFReport = async (subjectStats: SubjectStats[]): Promise<Blob> => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yOffset = 20;

    // Beautiful Header
    pdf.setFillColor(139, 92, 246); // Tailwind Violet 500
    pdf.rect(0, 0, pageWidth, 45, 'F');
    
    pdf.setFont('times', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(24);
    pdf.text('Subject-Wise Analysis Report', pageWidth / 2, 22, { align: 'center' });
    
    pdf.setFont('times', 'italic');
    pdf.setFontSize(12);
    pdf.setTextColor(237, 233, 254); // Violet 100
    pdf.text(`Pass Percentage Baseline: ${passPercentage}%  •  Total Subjects: ${subjectStats.length}`, pageWidth / 2, 32, { align: 'center' });

    yOffset = 55;

    // Grid Layout Settings
    const marginX = 20;
    const colWidth = (pageWidth - 2 * marginX - 10) / 2; // ~80mm per card
    const rowHeight = 42;
    const colSpacing = 10;
    const rowSpacing = 12;
    
    let xOffset = marginX;
    let columnNumber = 0;
    let pageNum = 1;

    for (const stats of subjectStats) {
      if (yOffset + rowHeight > pageHeight - 30) { 
        // Print page footer before creating new page
        pdf.setFont('times', 'normal');
        pdf.setFontSize(10);
        pdf.setTextColor(156, 163, 175);
        pdf.text(`Page ${pageNum}`, pageWidth / 2, pageHeight - 15, { align: 'center' });

        pdf.addPage(); 
        pageNum++;
        yOffset = 25; 
        xOffset = marginX;
        columnNumber = 0;
      }
      
      // Card Background (Light gray)
      pdf.setFillColor(249, 250, 251); 
      // Card Border (Soft gray)
      pdf.setDrawColor(226, 232, 240);
      pdf.roundedRect(xOffset, yOffset, colWidth, rowHeight, 4, 4, 'FD');
      
      // Card Inner Left Border (Accent line)
      let passColor = [16, 185, 129]; // Emerald 500
      if(stats.passRate < 50) passColor = [239, 68, 68]; // Red 500
      else if (stats.passRate < 75) passColor = [245, 158, 11]; // Amber 500
      
      pdf.setFillColor(passColor[0], passColor[1], passColor[2]);
      pdf.rect(xOffset, yOffset + 4, 3, rowHeight - 8, 'F'); 
      
      // Subject Title
      pdf.setFont('times', 'bold');
      pdf.setFontSize(14);
      pdf.setTextColor(31, 41, 55); 
      let subjectName = stats.subject;
      if (pdf.getTextWidth(subjectName) > colWidth - 15) {
         while(subjectName.length > 0 && pdf.getTextWidth(subjectName + '...') > colWidth - 15) {
             subjectName = subjectName.slice(0, -1);
         }
         subjectName += '...';
      }
      pdf.text(subjectName, xOffset + 8, yOffset + 9);
      
      // Separator
      pdf.setDrawColor(226, 232, 240);
      pdf.line(xOffset + 8, yOffset + 13, xOffset + colWidth - 8, yOffset + 13);
      
      // Details text
      pdf.setFont('times', 'normal');
      pdf.setFontSize(11);
      pdf.setTextColor(75, 85, 99);
      
      // Column 1
      pdf.text(`Average:`, xOffset + 8, yOffset + 21);
      pdf.text(`Pass Rate:`, xOffset + 8, yOffset + 27);
      pdf.text(`Failures:`, xOffset + 8, yOffset + 33);
      
      // Column 1 Values
      pdf.setFont('times', 'bold');
      pdf.setTextColor(17, 24, 39);
      pdf.text(`${stats.average.toFixed(2)}`, xOffset + 30, yOffset + 21);
      
      pdf.setTextColor(passColor[0], passColor[1], passColor[2]);
      pdf.text(`${stats.passRate.toFixed(1)}%`, xOffset + 30, yOffset + 27);
      
      if (stats.failureCount > 0) pdf.setTextColor(220, 38, 38);
      else pdf.setTextColor(16, 185, 129);
      pdf.text(`${stats.failureCount}`, xOffset + 30, yOffset + 33);
      
      // Column 2
      pdf.setFont('times', 'normal');
      pdf.setTextColor(75, 85, 99);
      const col2X = xOffset + colWidth / 2 + 5;
      pdf.text(`Highest:`, col2X, yOffset + 21);
      pdf.text(`Lowest:`, col2X, yOffset + 27);
      
      // Column 2 Values
      pdf.setFont('times', 'bold');
      pdf.setTextColor(17, 24, 39);
      pdf.text(`${stats.highest}`, col2X + 17, yOffset + 21);
      pdf.text(`${stats.lowest}`, col2X + 17, yOffset + 27);
      
      // Move to next card position
      columnNumber++;
      if (columnNumber === 2) {
         columnNumber = 0;
         xOffset = marginX;
         yOffset += rowHeight + rowSpacing;
      } else {
         xOffset += colWidth + colSpacing;
      }
    }

    // Add page footer for the final page
    pdf.setFont('times', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(156, 163, 175);
    pdf.text(`Page ${pageNum}`, pageWidth / 2, pageHeight - 15, { align: 'center' });
    
    return pdf.output('blob');
  };

  const downloadReports = async () => {
    try {
      setIsGenerating(true);
      const [excelBlob, pdfBlob] = await Promise.all([generateExcelReport(subjectStats), generatePDFReport(subjectStats)]);
      const zip = new JSZip();
      zip.file('subject-analysis.xlsx', excelBlob);
      zip.file('performance-insights.pdf', pdfBlob);
      const url = window.URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'analysis-reports.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to generate reports. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-6" ref={containerRef}>
      {/* Header Area */}
      <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex-shrink-0 transition-colors duration-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">SubjectAnalysis</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Detailed performance breakdown for {subjectStats.length} subjects</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onRetest}
            className="inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors"
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Retest Eligible
          </button>
          <button
            onClick={downloadReports}
            disabled={isGenerating}
            className={`inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Export Reports
          </button>
          <button
            onClick={onNext}
            className="inline-flex items-center px-6 py-2 border border-transparent text-sm font-bold rounded-xl text-white bg-violet-600 hover:bg-violet-700 shadow-lg hover:shadow-violet-200 transition-all transform hover:-translate-y-0.5"
          >
            AI Insights
            <ArrowRight className="ml-2 h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        {/* Sidebar List */}
        <div className="w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col overflow-hidden transition-colors duration-200">
          <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
            <h3 className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Subjects
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {subjectStats.map(stat => (
              <button
                key={stat.subject}
                onClick={() => setSelectedSubject(stat.subject)}
                className={`w-full text-left p-4 rounded-xl transition-all duration-200 border ${selectedSubject === stat.subject
                  ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800 shadow-sm'
                  : 'bg-white dark:bg-gray-800 border-transparent hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-200 dark:hover:border-gray-600'
                  }`}
              >
                <h4 className={`font-bold ${selectedSubject === stat.subject ? 'text-violet-700 dark:text-violet-300' : 'text-gray-800 dark:text-gray-200'}`}>
                  {stat.subject}
                </h4>
                <div className="flex justify-between mt-2 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Avg: {stat.average.toFixed(1)}</span>
                  <span className={`${stat.passRate >= 75 ? 'text-green-600 dark:text-green-400' : stat.passRate >= 50 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'} font-medium`}>
                    {stat.passRate.toFixed(0)}% Pass
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Detail View */}
        <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-y-auto p-6 transition-colors duration-200">
          {activeStats ? (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-6 border-b border-gray-100 dark:border-gray-700">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{activeStats.subject}</h2>
                  <div className="flex gap-4 mt-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                      <Users className="w-3 h-3 mr-1" />
                      {activeStats.studentRankings.length} Students
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${activeStats.passRate >= 80 ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                      }`}>
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {activeStats.passRate.toFixed(1)}% Pass Rate
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-100 dark:border-violet-800">
                  <p className="text-sm text-violet-600 dark:text-violet-300 mb-1">Average Score</p>
                  <p className="text-2xl font-bold text-violet-900 dark:text-violet-100">{activeStats.average.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-800">
                  <p className="text-sm text-green-600 dark:text-green-300 mb-1">Highest Score</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-100">{activeStats.highest}</p>
                </div>
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-800">
                  <p className="text-sm text-red-600 dark:text-red-300 mb-1">Lowest Score</p>
                  <p className="text-2xl font-bold text-red-900 dark:text-red-100">{activeStats.lowest}</p>
                </div>
                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-100 dark:border-orange-800">
                  <p className="text-sm text-orange-600 dark:text-orange-300 mb-1">Failures</p>
                  <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">{activeStats.failureCount}</p>
                </div>
              </div>

              {/* Subject Distribution Donut Chart */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center min-h-[300px]">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 self-start">Performance Distribution</h3>
                <div className="w-full h-64 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeStats.subjectDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {activeStats.subjectDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        iconType="circle"
                        formatter={(value) => <span className="text-gray-600 dark:text-gray-300 font-medium ml-2">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="h-80">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Mark Distribution</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeStats.distribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                      <XAxis dataKey="range" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                      <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="h-80">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Performance Curve</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activeStats.studentRankings}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                      <XAxis dataKey="name" hide />
                      <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                      />
                      <Line type="monotone" dataKey="marks" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Student Rankings</h3>
                <div className="overflow-hidden border border-gray-200 dark:border-gray-700 rounded-xl">
                  <div className="overflow-x-auto max-h-[400px]">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-900/50 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Rank</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Marks</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {activeStats.studentRankings.map((student) => (
                          <tr key={student.name} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              #{student.rank}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {student.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                              {student.marks}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${student.marks >= passPercentage ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                }`}>
                                {student.marks >= passPercentage ? (
                                  <>
                                    <GraduationCap className="w-3 h-3 mr-1" />
                                    Pass
                                  </>
                                ) : (
                                  <>
                                    <AlertTriangle className="w-3 h-3 mr-1" />
                                    Fail
                                  </>
                                )}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
              <BookOpen className="h-12 w-12 mb-4 opacity-50" />
              <p>Select a subject to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectAnalysis;