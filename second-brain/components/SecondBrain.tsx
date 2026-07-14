'use client';

import React, { useState, useEffect, createContext, useContext, useReducer, useRef } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  LayoutDashboard, CheckSquare, Calendar as CalendarIcon,
  Activity, Target, Book, BarChart3, Settings,
  Sun, Moon, Plus, Bell, Search, Flame, AlertTriangle,
  Gift, Check, Menu, CheckCircle2, Clock,
} from 'lucide-react';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart,
} from 'recharts';

// --- TIPOS Y MODELOS ---
type View = 'dashboard' | 'tasks' | 'habits' | 'settings' | 'calendar' | 'goals' | 'notes' | 'stats';
type Priority = 'baja' | 'media' | 'alta' | 'urgente';

interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  category: string;
}

interface Habit {
  id: string;
  title: string;
  streak: number;
  completedToday: boolean;
  icon: string;
}

interface Punishment {
  id: string;
  title: string;
  reason: string;
  active: boolean;
}

interface Reward {
  id: string;
  title: string;
  unlocked: boolean;
  cost: number;
}

interface UserSettings {
  name: string;
  theme: 'light' | 'dark';
  primaryColor: string;
  pomodoro: { work: number; break: number };
}

interface State {
  view: View;
  sidebarOpen: boolean;
  settings: UserSettings;
  tasks: Task[];
  habits: Habit[];
  punishments: Punishment[];
  rewards: Reward[];
}

const STORAGE_KEY = 'second-brain-state-v1';

// --- ESTADO INICIAL ---
const initialState: State = {
  view: 'dashboard',
  sidebarOpen: true,
  settings: {
    name: 'Alex',
    theme: 'dark',
    primaryColor: '#ffffff',
    pomodoro: { work: 25, break: 5 },
  },
  tasks: [
    { id: '1', title: 'Diseñar arquitectura base en Next.js', completed: false, priority: 'alta', category: 'Ingeniería' },
    { id: '2', title: 'Revisar métricas de conversión', completed: true, priority: 'media', category: 'Producto' },
    { id: '3', title: 'Entrenamiento fuerza (Pierna)', completed: false, priority: 'alta', category: 'Salud' },
  ],
  habits: [
    { id: '1', title: 'Meditar 10 min', streak: 45, completedToday: true, icon: '🧘‍♂️' },
    { id: '2', title: 'Leer 20 páginas', streak: 12, completedToday: false, icon: '📚' },
    { id: '3', title: 'Cero Azúcar', streak: 5, completedToday: false, icon: '🚫' },
  ],
  punishments: [
    { id: '1', title: '50 Flexiones', reason: 'Por romper la racha de lectura.', active: true },
    { id: '2', title: 'Ducha fría 5 min', reason: 'Por saltarte la meditación.', active: false },
    { id: '3', title: 'No redes sociales 24h', reason: 'Por posponer una tarea urgente.', active: false },
  ],
  rewards: [
    { id: '1', title: 'Comprar libro nuevo', unlocked: true, cost: 30 },
    { id: '2', title: 'Tarde libre de videojuegos', unlocked: false, cost: 50 },
  ],
};

type Action =
  | { type: 'HYDRATE'; payload: State }
  | { type: 'SET_VIEW'; payload: View }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'TOGGLE_THEME' }
  | { type: 'SET_NAME'; payload: string }
  | { type: 'TOGGLE_TASK'; payload: string }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'REORDER_TASKS'; payload: Task[] }
  | { type: 'TOGGLE_HABIT'; payload: string }
  | { type: 'RESOLVE_PUNISHMENT'; payload: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload };
    case 'SET_VIEW':
      return { ...state, view: action.payload };
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'TOGGLE_THEME':
      return { ...state, settings: { ...state.settings, theme: state.settings.theme === 'light' ? 'dark' : 'light' } };
    case 'SET_NAME':
      return { ...state, settings: { ...state.settings, name: action.payload } };
    case 'TOGGLE_TASK':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.payload ? { ...t, completed: !t.completed } : t)) };
    case 'ADD_TASK':
      return { ...state, tasks: [action.payload, ...state.tasks] };
    case 'REORDER_TASKS':
      return { ...state, tasks: action.payload };
    case 'TOGGLE_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) =>
          h.id === action.payload
            ? { ...h, completedToday: !h.completedToday, streak: h.completedToday ? Math.max(0, h.streak - 1) : h.streak + 1 }
            : h
        ),
      };
    case 'RESOLVE_PUNISHMENT':
      return { ...state, punishments: state.punishments.map((p) => (p.id === action.payload ? { ...p, active: false } : p)) };
    default:
      return state;
  }
}

const AppContext = createContext<{ state: State; dispatch: React.Dispatch<Action> } | undefined>(undefined);

function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
}

// --- UTILIDADES ---
const springTransition = { type: 'spring', stiffness: 400, damping: 30 } as const;
const staggerContainer = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: springTransition },
};

function generateId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2, 11);
}

// --- COMPONENTES UI ---
const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    variants={fadeUp}
    className={`bg-white/60 dark:bg-zinc-900/60 backdrop-blur-2xl border border-white/40 dark:border-zinc-800/50 shadow-xl shadow-zinc-200/20 dark:shadow-black/40 rounded-3xl overflow-hidden ${className}`}
  >
    {children}
  </motion.div>
);

const Badge = ({ children, color = 'zinc' }: { children: React.ReactNode; color?: 'zinc' | 'red' | 'blue' | 'orange' }) => {
  const colors: Record<string, string> = {
    zinc: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide ${colors[color]}`}>
      {children}
    </span>
  );
};

// --- LAYOUT COMPONENTS ---
const NAV_ITEMS: { id: View; icon: typeof LayoutDashboard; label: string }[] = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'tasks', icon: CheckSquare, label: 'Tareas' },
  { id: 'calendar', icon: CalendarIcon, label: 'Calendario' },
  { id: 'habits', icon: Activity, label: 'Hábitos & Rachas' },
  { id: 'goals', icon: Target, label: 'Objetivos' },
  { id: 'notes', icon: Book, label: 'Notas' },
  { id: 'stats', icon: BarChart3, label: 'Estadísticas' },
];

const Sidebar = () => {
  const { state, dispatch } = useAppContext();

  return (
    <motion.aside
      initial={false}
      animate={{ width: state.sidebarOpen ? 280 : 80 }}
      className="relative z-20 flex flex-col h-screen border-r border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-950/50 backdrop-blur-xl transition-colors duration-300 shrink-0"
    >
      <div className="flex items-center h-20 px-6 gap-3">
        <div className="w-8 h-8 rounded-xl bg-black dark:bg-white flex items-center justify-center shrink-0 shadow-lg shadow-black/20 dark:shadow-white/10">
          <div className="w-3 h-3 rounded-full bg-white dark:bg-black" />
        </div>
        <AnimatePresence mode="popLayout">
          {state.sidebarOpen && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="font-bold text-lg tracking-tight whitespace-nowrap"
            >
              Second Brain
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto hide-scrollbar" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const isActive = state.view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => dispatch({ type: 'SET_VIEW', payload: item.id })}
              className={`w-full flex items-center gap-4 px-3 py-3 rounded-2xl transition-all duration-200 group relative focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'bg-white dark:bg-zinc-800/80 shadow-sm text-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 hover:bg-zinc-200/30 dark:hover:bg-zinc-800/30'
              }`}
            >
              {isActive && (
                <motion.div layoutId="activeNav" className="absolute left-0 w-1 h-6 bg-zinc-900 dark:bg-zinc-100 rounded-r-full" />
              )}
              <item.icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              <AnimatePresence mode="popLayout">
                {state.sidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-200/50 dark:border-zinc-800/50">
        <button
          type="button"
          onClick={() => dispatch({ type: 'SET_VIEW', payload: 'settings' })}
          className={`w-full flex items-center gap-4 px-3 py-3 rounded-2xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            state.view === 'settings' ? 'bg-white dark:bg-zinc-800/80 shadow-sm text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <Settings className="w-5 h-5 shrink-0" />
          <AnimatePresence mode="popLayout">
            {state.sidebarOpen && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-medium">
                Configuración
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
};

const Topbar = () => {
  const { state, dispatch } = useAppContext();

  return (
    <header className="h-20 flex items-center justify-between px-8 z-10 relative">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
          aria-label="Alternar barra lateral"
          className="p-2 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 transition-colors text-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="relative hidden sm:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar tareas, notas..."
            className="w-64 pl-10 pr-4 py-2 bg-zinc-200/50 dark:bg-zinc-900/50 border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 rounded-2xl text-sm outline-none transition-all placeholder:text-zinc-400 text-zinc-800 dark:text-zinc-200"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
          aria-label="Cambiar tema"
          className="p-2 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 transition-colors text-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {state.settings.theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <button
          type="button"
          aria-label="Notificaciones"
          className="p-2 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 transition-colors text-zinc-500 relative focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full border-2 border-zinc-50 dark:border-zinc-950" />
        </button>
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-zinc-700 to-zinc-900 dark:from-zinc-200 dark:to-zinc-400 shadow-inner flex items-center justify-center text-white dark:text-black font-bold text-sm tracking-wider uppercase">
          {state.settings.name.slice(0, 2)}
        </div>
      </div>
    </header>
  );
};

// --- VIEWS ---
const Dashboard = () => {
  const { state } = useAppContext();
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const timer = setInterval(() => setTime(new Date()), 1000 * 30);
    return () => clearInterval(timer);
  }, []);

  const activePunishments = state.punishments.filter((p) => p.active);
  const pendingTasks = state.tasks.filter((t) => !t.completed).length;
  const maxStreak = state.habits.reduce((max, h) => Math.max(max, h.streak), 0);

  const chartData = [
    { name: 'Lun', prod: 40 }, { name: 'Mar', prod: 70 },
    { name: 'Mié', prod: 65 }, { name: 'Jue', prod: 85 },
    { name: 'Vie', prod: 90 }, { name: 'Sáb', prod: 50 },
    { name: 'Dom', prod: 60 },
  ];

  const activityFeed = [
    { label: 'Completaste "Revisar métricas"', hoursAgo: 2 },
    { label: 'Racha de Meditación +1', hoursAgo: 4 },
    { label: 'Castigo asignado', hoursAgo: 6 },
  ];

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="p-8 max-w-6xl mx-auto space-y-8">
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mb-12">
        <div>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium mb-2 capitalize" suppressHydrationWarning>
            {time ? time.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) : ' '}
          </p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Buenos días, {state.settings.name}.
          </h1>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-4xl md:text-5xl font-light tracking-tighter tabular-nums text-zinc-900 dark:text-zinc-50" suppressHydrationWarning>
            {time ? time.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 flex flex-col justify-between group cursor-default hover:border-blue-500/30 transition-colors">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl group-hover:scale-110 transition-transform">
              <CheckSquare className="w-6 h-6" />
            </div>
            <Badge color="blue">Hoy</Badge>
          </div>
          <div className="mt-6">
            <h3 className="text-4xl font-bold tracking-tight">{pendingTasks}</h3>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 font-medium">Tareas pendientes</p>
          </div>
        </Card>

        <Card className="p-6 flex flex-col justify-between group hover:border-orange-500/30 transition-colors">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl group-hover:scale-110 transition-transform">
              <Flame className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-6">
            <h3 className="text-4xl font-bold tracking-tight">
              {maxStreak} <span className="text-xl font-normal text-zinc-400">días</span>
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 font-medium">Racha máxima actual</p>
          </div>
        </Card>

        {activePunishments.length > 0 ? (
          <Card className="p-6 flex flex-col justify-between bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/30 col-span-1 md:col-span-2 lg:col-span-1 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <AlertTriangle className="w-32 h-32 text-red-500" />
            </div>
            <div className="flex justify-between items-start relative z-10">
              <div className="p-3 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-2xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <Badge color="red">Castigo Activo</Badge>
            </div>
            <div className="mt-6 relative z-10">
              <h3 className="text-2xl font-bold text-red-900 dark:text-red-100">{activePunishments[0].title}</h3>
              <p className="text-red-600/80 dark:text-red-400 mt-1 text-sm font-medium">{activePunishments[0].reason}</p>
            </div>
          </Card>
        ) : (
          <Card className="p-6 flex flex-col justify-between col-span-1 md:col-span-2 lg:col-span-1 border-green-200 dark:border-green-900/30">
            <div className="flex justify-between items-start">
              <div className="p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-2xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-6">
              <h3 className="text-2xl font-bold text-green-900 dark:text-green-100">Cero Castigos</h3>
              <p className="text-green-600/80 dark:text-green-400 mt-1 font-medium">Mantén el ritmo, excelente trabajo.</p>
            </div>
          </Card>
        )}

        <Card className="p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-2xl">
              <Gift className="w-6 h-6" />
            </div>
            <Badge color="zinc">250 pts</Badge>
          </div>
          <div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium mb-2">Próxima recompensa</p>
            <div className="flex justify-between text-sm font-medium mb-1">
              <span>Libro Nuevo</span>
              <span>80%</span>
            </div>
            <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-2 overflow-hidden">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: '80%' }} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="col-span-1 lg:col-span-2 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold tracking-tight">Productividad Semanal</h3>
            <select className="bg-zinc-100 dark:bg-zinc-800 border-none text-sm rounded-xl px-3 py-1 outline-none text-zinc-600 dark:text-zinc-300 font-medium">
              <option>Esta semana</option>
              <option>Mes pasado</option>
            </select>
          </div>
          <div className="flex-1 min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={state.settings.theme === 'dark' ? '#fafafa' : '#18181b'} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={state.settings.theme === 'dark' ? '#fafafa' : '#18181b'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '16px',
                    border: 'none',
                    background: state.settings.theme === 'dark' ? '#18181b' : '#ffffff',
                    color: state.settings.theme === 'dark' ? '#fff' : '#000',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                  }}
                  itemStyle={{ fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="prod" stroke={state.settings.theme === 'dark' ? '#fafafa' : '#18181b'} strokeWidth={3} fillOpacity={1} fill="url(#colorProd)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold tracking-tight">Actividad</h3>
          </div>
          <div className="space-y-6">
            {activityFeed.map((item, i) => (
              <div key={item.label} className="flex gap-4 items-start relative before:absolute before:left-[11px] before:top-8 before:bottom-[-24px] before:w-[2px] before:bg-zinc-200 dark:before:bg-zinc-800 last:before:hidden">
                <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 border-4 border-white dark:border-zinc-900 z-10 shrink-0 mt-1" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-0.5">Hace {item.hoursAgo} horas</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </motion.div>
  );
};

const TasksView = () => {
  const { state, dispatch } = useAppContext();
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const newTask: Task = {
      id: generateId(),
      title: newTaskTitle.trim(),
      completed: false,
      priority: 'media',
      category: 'General',
    };
    dispatch({ type: 'ADD_TASK', payload: newTask });
    setNewTaskTitle('');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="p-8 max-w-4xl mx-auto space-y-8">
      <motion.div variants={fadeUp} className="flex flex-col gap-2 mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Tareas</h1>
        <p className="text-zinc-500">Organiza tu día. Arrastra para reordenar.</p>
      </motion.div>

      <Card className="p-2 mb-8 shadow-md">
        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Añadir nueva tarea..."
            aria-label="Añadir nueva tarea"
            className="flex-1 bg-transparent border-none px-4 py-3 outline-none text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
          />
          <button
            type="submit"
            disabled={!newTaskTitle.trim()}
            className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black px-4 py-3 rounded-2xl font-medium hover:scale-[1.02] active:scale-[0.98] transition-transform disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <Plus className="w-5 h-5" />
          </button>
        </form>
      </Card>

      <div className="space-y-2">
        {state.tasks.length === 0 ? (
          <p className="text-center text-zinc-400 py-12">No tienes tareas todavía. ¡Añade la primera!</p>
        ) : (
          <Reorder.Group axis="y" values={state.tasks} onReorder={(newOrder) => dispatch({ type: 'REORDER_TASKS', payload: newOrder })}>
            <AnimatePresence>
              {state.tasks.map((task) => (
                <Reorder.Item key={task.id} value={task} variants={fadeUp} initial="hidden" animate="show" exit={{ opacity: 0, height: 0, marginBottom: 0 }}>
                  <Card className={`p-4 mb-3 flex items-center gap-4 cursor-grab active:cursor-grabbing hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors ${task.completed ? 'opacity-60' : ''}`}>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'TOGGLE_TASK', payload: task.id })}
                      aria-label={task.completed ? `Marcar "${task.title}" como pendiente` : `Marcar "${task.title}" como completada`}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        task.completed ? 'bg-zinc-900 border-zinc-900 dark:bg-zinc-100 dark:border-zinc-100' : 'border-zinc-300 dark:border-zinc-600 hover:border-zinc-500'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5 text-white dark:text-black" />}
                    </button>
                    <div className="flex-1">
                      <p className={`font-medium text-base transition-all ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-900 dark:text-zinc-100'}`}>
                        {task.title}
                      </p>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity md:opacity-100">
                      <Badge color={task.priority === 'alta' ? 'red' : 'zinc'}>{task.priority}</Badge>
                      <Badge>{task.category}</Badge>
                    </div>
                  </Card>
                </Reorder.Item>
              ))}
            </AnimatePresence>
          </Reorder.Group>
        )}
      </div>
    </motion.div>
  );
};

const HabitsView = () => {
  const { state, dispatch } = useAppContext();

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="p-8 max-w-6xl mx-auto space-y-8">
      <motion.div variants={fadeUp} className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Hábitos & Rachas</h1>
          <p className="text-zinc-500">Forja tu disciplina. Cuidado con romper las cadenas.</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.habits.map((habit) => (
          <Card key={habit.id} className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-2xl">
                {habit.icon}
              </div>
              <div className="text-right">
                <span className="text-3xl font-bold tracking-tighter tabular-nums flex items-center justify-end gap-1">
                  {habit.streak} <Flame className="w-5 h-5 text-orange-500" />
                </span>
                <span className="text-xs text-zinc-500 uppercase font-bold tracking-wider">Días seguidos</span>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-4">{habit.title}</h3>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_HABIT', payload: habit.id })}
                className={`w-full py-3 rounded-2xl font-bold transition-all ${
                  habit.completedToday
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800'
                    : 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black hover:scale-[1.02] active:scale-[0.98]'
                }`}
              >
                {habit.completedToday ? 'Completado Hoy' : 'Marcar como completado'}
              </button>
            </div>
          </Card>
        ))}

        <Card className="p-6 border-dashed border-2 bg-transparent dark:bg-transparent flex flex-col items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:border-zinc-400 cursor-pointer transition-colors min-h-[200px]">
          <Plus className="w-8 h-8 mb-2" />
          <p className="font-bold">Crear nuevo hábito</p>
        </Card>
      </div>

      {state.punishments.filter((p) => p.active).length > 0 && (
        <motion.div variants={fadeUp} className="mt-12">
          <h2 className="text-2xl font-bold mb-6 text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle /> Castigos Pendientes
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.punishments.filter((p) => p.active).map((p) => (
              <Card key={p.id} className="p-4 bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900 flex justify-between items-center">
                <span className="font-bold text-red-900 dark:text-red-100">{p.title}</span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'RESOLVE_PUNISHMENT', payload: p.id })}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold transition-colors"
                >
                  Cumplir
                </button>
              </Card>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

const SettingsView = () => {
  const { state, dispatch } = useAppContext();
  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="p-8 max-w-3xl mx-auto space-y-8">
      <motion.div variants={fadeUp}>
        <h1 className="text-4xl font-bold tracking-tight mb-2">Configuración</h1>
        <p className="text-zinc-500">Personaliza tu Second Brain.</p>
      </motion.div>

      <Card className="p-6 space-y-6">
        <div>
          <label htmlFor="name-input" className="block text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-2">
            Nombre
          </label>
          <input
            id="name-input"
            type="text"
            value={state.settings.name}
            onChange={(e) => dispatch({ type: 'SET_NAME', payload: e.target.value })}
            className="w-full px-4 py-3 bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <label className="block text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4">Apariencia</label>
          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
            className="flex items-center gap-3 px-4 py-3 bg-zinc-100 dark:bg-zinc-800 rounded-2xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors font-medium w-full text-left"
          >
            {state.settings.theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            Cambiar a modo {state.settings.theme === 'dark' ? 'Claro' : 'Oscuro'}
          </button>
        </div>
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 opacity-60">
          <p className="text-sm font-medium text-zinc-500 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Horarios de Trabajo & Pomodoro (Desarrollo futuro)
          </p>
        </div>
      </Card>
    </motion.div>
  );
};

const WipView = () => (
  <motion.div variants={fadeUp} initial="hidden" animate="show" exit="hidden" className="flex flex-col items-center justify-center h-full text-zinc-400">
    <Settings className="w-16 h-16 mb-4 animate-spin-slow opacity-20" />
    <h2 className="text-2xl font-bold tracking-tight text-zinc-500">Módulo en Desarrollo</h2>
    <p className="mt-2 text-sm">Calidad Apple requiere tiempo.</p>
  </motion.div>
);

// --- MAIN APP COMPONENT ---
const SecondBrainContent = () => {
  const { state } = useAppContext();

  return (
    <div className={`min-h-screen flex ${state.settings.theme === 'dark' ? 'dark' : ''}`}>
      <div className="fixed inset-0 bg-[#fbfbfb] dark:bg-[#0a0a0a] transition-colors duration-500 z-0" />
      <div className="fixed top-0 left-1/4 w-[50vw] h-[50vw] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed bottom-0 right-1/4 w-[40vw] h-[40vw] bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl pointer-events-none z-0" />

      <Sidebar />

      <main className="flex-1 relative z-10 flex flex-col overflow-hidden h-screen">
        <Topbar />
        <div className="flex-1 overflow-y-auto hide-scrollbar pb-20">
          <AnimatePresence mode="wait">
            {state.view === 'dashboard' && <Dashboard key="dashboard" />}
            {state.view === 'tasks' && <TasksView key="tasks" />}
            {state.view === 'habits' && <HabitsView key="habits" />}
            {state.view === 'settings' && <SettingsView key="settings" />}
            {(['calendar', 'goals', 'notes', 'stats'] as View[]).includes(state.view) && <WipView key="wip" />}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default function SecondBrain() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydrated = useRef(false);

  // Cargar estado guardado en localStorage al montar
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as State;
        dispatch({ type: 'HYDRATE', payload: parsed });
      }
    } catch {
      // localStorage no disponible o datos corruptos: se ignora y se usa el estado inicial
    } finally {
      hydrated.current = true;
    }
  }, []);

  // Guardar estado en localStorage en cada cambio (tras la hidratación inicial)
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // almacenamiento lleno o no disponible: se ignora silenciosamente
    }
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <SecondBrainContent />
    </AppContext.Provider>
  );
}
