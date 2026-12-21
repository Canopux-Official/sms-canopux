import React, { useState } from 'react';
import {
    Box,
    CircularProgress,
    Alert,
    Snackbar,
    useMediaQuery,
    useTheme,
    Container,
} from '@mui/material';
import { Stack } from '@mui/system';

import { AttendanceHeader } from './AttendanceHeader';
import { AttendanceGrid } from './AttendanceGrid';
import { MobileAttendanceView } from './MobileAttendanceView';
import { AttendanceFilters } from './AttendanceFilter';
import { useAttendance } from '../hooks/useAttendance';
import { getClassOptions, needsStream } from '../utils/DateUtils';

const AttendanceManagement: React.FC = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [snackbar, setSnackbar] = useState<{
        open: boolean;
        message: string;
        severity: 'success' | 'error' | 'info' | 'warning';
    }>({
        open: false,
        message: '',
        severity: 'success',
    });

    const {
        students,
        loading,
        syncing,
        error,
        filters,
        dayHeaders,
        monthName,
        isCurrentMonth,
        dirtyCount,
        updateFilters,
        toggleAttendance,
        markAllForDay,
        syncChanges,
    } = useAttendance();

    const handleFilterChange = (newFilters: any) => {
        updateFilters(newFilters);
    };

    const handleToggleAttendance = (studentId: string, day: number) => {
        toggleAttendance(studentId, day);
    };

    const handleMarkAllPresent = (day: number) => {
        markAllForDay(day, true);
        setSnackbar({
            open: true,
            message: `Marked all students as Present for Day ${day}`,
            severity: 'success',
        });
    };

    const handleMarkAllAbsent = (day: number) => {
        markAllForDay(day, false);
        setSnackbar({
            open: true,
            message: `Marked all students as Absent for Day ${day}`,
            severity: 'success',
        });
    };

    const handleSaveChanges = async () => {
        try {
            const result = await syncChanges();
            setSnackbar({
                open: true,
                message: `Successfully synced ${result?.data.validUpdates || dirtyCount} attendance records`,
                severity: 'success',
            });
        } catch (err) {
            setSnackbar({
                open: true,
                message: (err as Error)?.message || 'Failed to sync changes',
                severity: 'error',
            });
        }
    };

    const handleSnackbarClose = () => {
        setSnackbar((prev) => ({ ...prev, open: false }));
    };

    if (loading) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: '100vh',
                }}
            >
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth={false} disableGutters>
            <Box sx={{ flexGrow: 1 }}>
                <Box sx={{ mb: { xs: 2, md: 3 } }}>
                    <AttendanceFilters
                        filters={filters}
                        onFilterChange={handleFilterChange}
                    />
                </Box>

                <Box sx={{ mb: { xs: 2, md: 3 } }}>
                    <AttendanceHeader
                        monthName={monthName}
                        year={filters.year!}
                        dirtyCount={dirtyCount}
                        dayHeaders={dayHeaders}
                        isCurrentMonth={isCurrentMonth}
                        syncing={syncing}
                        onMarkAllPresent={handleMarkAllPresent}
                        onMarkAllAbsent={handleMarkAllAbsent}
                        onSaveChanges={handleSaveChanges}
                    />
                </Box>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }} onClose={() => { }}>
                        {error}
                    </Alert>
                )}

                {needsStream(filters.currentClass) && !filters.streamId ? (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        Pick a stream to see {getClassOptions().find((c) => c.value === filters.currentClass)?.label ?? 'this class'} students.
                    </Alert>
                ) : isMobile ? (
                    <MobileAttendanceView
                        students={students}
                        dayHeaders={dayHeaders}
                        month={filters.month!}
                        year={filters.year!}
                        onToggleAttendance={handleToggleAttendance}
                    />
                ) : (
                    <Stack
                        direction="row"
                        spacing={{ xs: 1.5, md: 3 }}
                        sx={{
                            height: {
                                sm: 'calc(100vh - 320px)',
                                md: 'calc(100vh - 350px)',
                            },
                            minHeight: 400,
                        }}
                    >

                        <Box
                            sx={{
                                flex: 1,
                                minWidth: 0,
                                height: '100%',
                                overflow: 'hidden',
                            }}
                        >
                            <AttendanceGrid
                                students={students}
                                dayHeaders={dayHeaders}
                                month={filters.month!}
                                year={filters.year!}
                                onToggleAttendance={handleToggleAttendance}
                            />
                        </Box>
                    </Stack>
                )}

                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={4000}
                    onClose={handleSnackbarClose}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                >
                    <Alert
                        onClose={handleSnackbarClose}
                        severity={snackbar.severity}
                        sx={{ width: '100%' }}
                    >
                        {snackbar.message}
                    </Alert>
                </Snackbar>
            </Box>
        </Container>
    );
};

export default AttendanceManagement;
