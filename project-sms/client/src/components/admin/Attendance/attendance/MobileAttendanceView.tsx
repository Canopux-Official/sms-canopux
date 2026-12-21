import React, { useRef } from 'react';
import {
    Box,
    Typography,
    Chip,
    alpha,
} from '@mui/material';
import {
    CheckCircle as PresentIcon,
    Cancel as AbsentIcon,
    Remove as NoRecordIcon,
} from '@mui/icons-material';
import { getWeekday, isToday } from '../utils/DateUtils';
import type { StudentWithDirtyFlag } from '../types';

interface MobileAttendanceViewProps {
    students: StudentWithDirtyFlag[];
    dayHeaders: number[];
    month: number;
    year: number;
    onToggleAttendance: (studentId: string, day: number) => void;
}

export const MobileAttendanceView: React.FC<MobileAttendanceViewProps> = ({
    students,
    dayHeaders,
    month,
    year,
    onToggleAttendance,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const getStatusIcon = (status: boolean | null) => {
        if (status === true)
            return <PresentIcon sx={{ fontSize: 18, color: 'success.main' }} />;
        if (status === false)
            return <AbsentIcon sx={{ fontSize: 18, color: 'error.main' }} />;
        return <NoRecordIcon sx={{ fontSize: 18, color: 'text.disabled' }} />;
    };

    const getAttendancePercentage = (student: StudentWithDirtyFlag): number => {
        const { present, absent } = student.attendance.stats;
        const total = present + absent;
        return total > 0 ? Math.round((present / total) * 100) : 0;
    };

    const getPercentageColor = (percentage: number): 'success' | 'warning' | 'error' => {
        if (percentage >= 75) return 'success';
        if (percentage >= 50) return 'warning';
        return 'error';
    };

    if (students.length === 0) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body1" color="text.secondary">
                    No students found for the selected filters
                </Typography>
            </Box>
        );
    }

    return (
        <Box
            sx={{
                display: 'flex',
                height: 'calc(100vh - 200px)',
                overflow: 'hidden',
            }}
        >
            <Box
                sx={{
                    width: 140,
                    minWidth: 140,
                    flexShrink: 0,
                    borderRight: 2,
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                    backgroundColor: 'background.paper',
                }}
            >
                <Box
                    sx={{
                        p: 1,
                        borderBottom: 2,
                        borderColor: 'divider',
                        backgroundColor: 'primary.main',
                        height: 60,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        sx={{ color: 'primary.contrastText' }}
                    >
                        Students
                    </Typography>
                </Box>

                <Box
                    sx={{
                        flex: 1,
                        overflowY: 'auto',
                        overflowX: 'hidden',
                        '&::-webkit-scrollbar': {
                            width: 6,
                        },
                        '&::-webkit-scrollbar-track': {
                            backgroundColor: 'rgba(0,0,0,0.05)',
                        },
                        '&::-webkit-scrollbar-thumb': {
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            borderRadius: 3,
                            '&:hover': {
                                backgroundColor: 'rgba(0,0,0,0.3)',
                            },
                        },
                    }}
                    onScroll={(e) => {
                        if (scrollRef.current) {
                            scrollRef.current.scrollTop = e.currentTarget.scrollTop;
                        }
                    }}
                >
                    {students.map((student) => {
                        const percentage = getAttendancePercentage(student);
                        return (
                            <Box
                                key={student.studentId}
                                sx={{
                                    p: 1,
                                    borderBottom: 1,
                                    borderColor: 'divider',
                                    borderLeft: student.isDirty ? 4 : 0,
                                    borderLeftColor: 'warning.main',
                                    backgroundColor: (theme) => student.isDirty
                                        ? alpha(theme.palette.warning.main, 0.08)
                                        : theme.palette.background.paper,
                                    height: 70,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                }}
                            >
                                <Typography
                                    variant="body2"
                                    fontWeight="bold"
                                    sx={{
                                        mb: 0.3,
                                        fontSize: '0.8rem',
                                        lineHeight: 1.2,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {student.name}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    display="block"
                                    color="text.secondary"
                                    sx={{ 
                                        fontSize: '0.65rem', 
                                        mb: 0.3,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {student.currentClass}
                                    {student.stream && ` - ${student.stream}`}
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                                    <Chip
                                        label={`${percentage}%`}
                                        size="small"
                                        color={getPercentageColor(percentage)}
                                        sx={{ height: 14, fontSize: '0.55rem', width: 'fit-content' }}
                                    />
                                    {student.isDirty && (
                                        <Chip
                                            label="Unsaved"
                                            size="small"
                                            color="warning"
                                            sx={{ height: 14, fontSize: '0.55rem', width: 'fit-content' }}
                                        />
                                    )}
                                </Box>
                            </Box>
                        );
                    })}
                </Box>
            </Box>

            <Box
                sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}
            >
                <Box
                    ref={scrollRef}
                    sx={{
                        flex: 1,
                        overflowX: 'auto',
                        overflowY: 'auto',
                        '&::-webkit-scrollbar': {
                            width: 6,
                            height: 6,
                        },
                        '&::-webkit-scrollbar-track': {
                            backgroundColor: 'rgba(0,0,0,0.05)',
                        },
                        '&::-webkit-scrollbar-thumb': {
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            borderRadius: 3,
                            '&:hover': {
                                backgroundColor: 'rgba(0,0,0,0.3)',
                            },
                        },
                    }}
                >
                    <Box sx={{ minWidth: 'max-content' }}>
                        <Box
                            sx={{
                                display: 'flex',
                                borderBottom: 2,
                                borderColor: 'divider',
                                position: 'sticky',
                                top: 0,
                                zIndex: 1,
                                backgroundColor: 'primary.main',
                            }}
                        >
                            {dayHeaders.map((day) => {
                                const isTodayCell = isToday(day, month, year);
                                return (
                                    <Box
                                        key={day}
                                        sx={{
                                            minWidth: 60,
                                            width: 60,
                                            p: 1,
                                            textAlign: 'center',
                                            borderRight: 1,
                                            borderColor: 'rgba(255,255,255,0.2)',
                                            backgroundColor: isTodayCell
                                                ? 'primary.dark'
                                                : 'primary.main',
                                            height: 60,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            fontWeight="bold"
                                            display="block"
                                            sx={{
                                                color: 'primary.contrastText',
                                                fontSize: '0.75rem',
                                            }}
                                        >
                                            {day}
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            display="block"
                                            sx={{
                                                fontSize: '0.65rem',
                                                color: 'primary.contrastText',
                                                opacity: 0.9,
                                            }}
                                        >
                                            {getWeekday(day, month, year)}
                                        </Typography>
                                    </Box>
                                );
                            })}
                        </Box>

                        {students.map((student) => (
                            <Box
                                key={student.studentId}
                                sx={{
                                    display: 'flex',
                                    borderBottom: 1,
                                    borderColor: 'divider',
                                    height: 70,
                                }}
                            >
                                {dayHeaders.map((day) => {
                                    const status = student.attendance.days[day.toString()];
                                    const isTodayCell = isToday(day, month, year);
                                    const isDirtyDay =
                                        student.isDirty && student.dirtyDays?.has(day);

                                    return (
                                        <Box
                                            key={day}
                                            sx={{
                                                minWidth: 60,
                                                width: 60,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                borderRight: 1,
                                                borderColor: 'divider',
                                                cursor: 'pointer',
                                                backgroundColor: (theme) => isTodayCell
                                                    ? alpha(theme.palette.primary.main, 0.06)
                                                    : isDirtyDay
                                                        ? alpha(theme.palette.warning.main, 0.12)
                                                        : theme.palette.background.paper,
                                                transition: 'all 0.2s',
                                                '&:hover': {
                                                    backgroundColor: 'action.hover',
                                                    transform: 'scale(1.1)',
                                                },
                                            }}
                                            onClick={() =>
                                                onToggleAttendance(student.studentId, day)
                                            }
                                        >
                                            {getStatusIcon(status)}
                                        </Box>
                                    );
                                })}
                            </Box>
                        ))}
                    </Box>
                </Box>
            </Box>
        </Box>
    );
};
