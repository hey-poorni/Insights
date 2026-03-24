
import React from 'react';
import { ArrowLeft, AlertTriangle, FileText, CheckCircle } from 'lucide-react';

interface RetestListProps {
    data: any[];
    passPercentage: number;
    onBack: () => void;
}

interface StudentFailure {
    name: string;
    rollNumber: string;
    failedSubjects: string[];
    failureCount: number;
}

const RetestList: React.FC<RetestListProps> = ({ data, passPercentage, onBack }) => {
    const getEligibleStudents = (): StudentFailure[] => {
        const studentMap = new Map<string, { name: string; failures: string[] }>();

        data.forEach((record) => {
            const { name, roll_number, subject, marks } = record;
            // Use roll_number as key if available, otherwise name
            const key = roll_number || name;

            if (!studentMap.has(key)) {
                studentMap.set(key, { name: name, failures: [] });
            }

            if (Number(marks) < passPercentage) {
                studentMap.get(key)?.failures.push(subject);
            }
        });

        const result: StudentFailure[] = [];
        studentMap.forEach((value, key) => {
            if (value.failures.length > 0) {
                result.push({
                    name: value.name,
                    rollNumber: key,
                    failedSubjects: value.failures,
                    failureCount: value.failures.length,
                });
            }
        });

        return result.sort((a, b) => b.failureCount - a.failureCount);
    };

    const eligibleStudents = getEligibleStudents();

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] gap-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex-shrink-0 transition-colors duration-200">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Students Eligible for Retest</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        List of students who failed one or more subjects (Pass Mark: {passPercentage})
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

            {/* Content */}
            <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col transition-colors duration-200">
                {eligibleStudents.length > 0 ? (
                    <div className="overflow-y-auto flex-1 p-6">
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-900/30 flex items-center gap-4">
                                <div className="p-3 bg-red-100 dark:bg-red-900/40 rounded-full text-red-600 dark:text-red-400">
                                    <AlertTriangle className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm text-red-600 dark:text-red-300 font-medium">Total Eligible</p>
                                    <p className="text-2xl font-bold text-red-900 dark:text-red-100">{eligibleStudents.length}</p>
                                </div>
                            </div>
                            <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-100 dark:border-orange-900/30 flex items-center gap-4">
                                <div className="p-3 bg-orange-100 dark:bg-orange-900/40 rounded-full text-orange-600 dark:text-orange-400">
                                    <FileText className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm text-orange-600 dark:text-orange-300 font-medium">Total Failed Subjects</p>
                                    <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">
                                        {eligibleStudents.reduce((acc, curr) => acc + curr.failureCount, 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-hidden border border-gray-200 dark:border-gray-700 rounded-xl">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-900/50">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Student Name
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Subjects Failed
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Failed Subjects List
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {eligibleStudents.map((student, index) => (
                                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900 dark:text-white">{student.name}</div>
                                                {student.rollNumber !== student.name && (
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">{student.rollNumber}</div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                                    {student.failureCount}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {student.failedSubjects.map((subject, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                                                        >
                                                            {subject}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-500 dark:text-gray-400">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Students Eligible for Retest</h3>
                        <p className="max-w-md">
                            Great news! All students have scored above the pass percentage of {passPercentage}%.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RetestList;
