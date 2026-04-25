import { FileUp, Database, BarChart2, BrainCircuit, LogOut, Sun, Moon, AlertTriangle, User, GitCompare } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface SidebarProps {
    currentStep: 'upload' | 'preprocess' | 'analysis' | 'insights' | 'retest' | 'profiles' | 'compare';
    onNavigate: (step: 'upload' | 'preprocess' | 'analysis' | 'insights' | 'retest' | 'profiles' | 'compare') => void;
    canNavigate: {
        upload: boolean;
        preprocess: boolean;
        analysis: boolean;
        insights: boolean;
        retest?: boolean;
        profiles?: boolean;
        compare?: boolean;
    };
    hasHistoricalData?: boolean;
    onReset: () => void;
}

export default function Sidebar({ currentStep, onNavigate, canNavigate, hasHistoricalData, onReset }: SidebarProps) {
    const { theme, toggleTheme } = useTheme();
    const userName = localStorage.getItem('userName') || 'User';

    const handleLogout = () => {
        if (window.confirm('Are you sure you want to exit?')) {
            onNavigate('landing' as any);
        }
    };

    const navItems = [
        {
            id: 'upload',
            label: 'Project Setup',
            icon: FileUp,
            description: 'Upload & Configure'
        },
        {
            id: 'preprocess',
            label: 'Data Studio',
            icon: Database,
            description: 'Clean & Validate'
        },
        {
            id: 'analysis',
            label: 'Subject Analysis',
            icon: BarChart2,
            description: 'Detailed Breakdown'
        },
        {
            id: 'insights',
            label: 'AI Insights',
            icon: BrainCircuit,
            description: 'Smart Summary'
        },
        {
            id: 'retest',
            label: 'Retest Management',
            icon: AlertTriangle,
            description: 'Failed Students List'
        },
        {
            id: 'profiles',
            label: 'Student Profiles',
            icon: User,
            description: 'Individual Report Cards'
        },
        ...(hasHistoricalData ? [{
            id: 'compare',
            label: 'Compare Results',
            icon: GitCompare,
            description: 'Term vs Term'
        }] : [])
    ] as const;

    return (
        <div className="h-screen w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col fixed left-0 top-0 shadow-sm z-50 transition-colors duration-200">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3">
                    <img src="/logo.svg" alt="EduInsights Logo" className="h-10 w-10" />
                    <div>
                        <h1 className="font-bold text-gray-900 dark:text-white text-lg leading-tight">EduInsights</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Dashboard</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                <div className="px-3 mb-2">
                    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Workflow</p>
                </div>

                {navItems.map((item) => {
                    const isActive = currentStep === item.id;
                    const isEnabled = canNavigate[item.id as keyof typeof canNavigate];
                    const Icon = item.icon;

                    return (
                        <button
                            key={item.id}
                            onClick={() => isEnabled && onNavigate(item.id as any)}
                            disabled={!isEnabled}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left group relative
                ${isActive
                                    ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 shadow-sm ring-1 ring-violet-100 dark:ring-violet-800'
                                    : isEnabled
                                        ? 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                                        : 'text-gray-300 dark:text-gray-600 cursor-not-allowed opacity-60'
                                }
              `}
                        >
                            {isActive && (
                                <div className="absolute left-0 top-3 bottom-3 w-1 bg-violet-600 rounded-r-full" />
                            )}

                            <Icon className={`h-5 w-5 ${isActive ? 'text-violet-600 dark:text-violet-400' : isEnabled ? 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200' : 'text-gray-300 dark:text-gray-600'}`} />

                            <div>
                                <p className={`font-medium text-sm ${isActive ? 'text-violet-900 dark:text-violet-100' : ''}`}>{item.label}</p>
                                <p className={`text-xs ${isActive ? 'text-violet-500 dark:text-violet-400' : 'text-gray-400 dark:text-gray-500'}`}>{item.description}</p>
                            </div>

                            {isActive && (
                                <div className="ml-auto w-2 h-2 rounded-full bg-violet-500" />
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 dark:text-violet-400 font-bold text-lg">
                        {userName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Welcome back,</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[140px]">{userName}</p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={toggleTheme}
                        className="flex-1 p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors flex items-center justify-center gap-2 shadow-sm"
                        title="Toggle Theme"
                    >
                        {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                        <span className="text-xs font-medium">{theme === 'light' ? 'Dark' : 'Light'}</span>
                    </button>
                    <button
                        onClick={handleLogout}
                        className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 transition-colors shadow-sm"
                        title="Exit Dashboard"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
