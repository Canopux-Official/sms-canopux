// import PageTitle from '../../PageTitle';
// import { useEffect, useMemo, useState } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import {
//     Container,
//     useTheme,
//     Box,
//     Typography,
//     Button,
//     CircularProgress,
//     Alert,
//     Snackbar,
//     Paper,
//     TextField,
//     Chip,
//     Tooltip,
// } from '@mui/material';
// import SaveIcon from '@mui/icons-material/Save';
// import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
// import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
// import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
// import type { Branding, BrandingResponse } from './types';
// import { brandingService } from './services/adminBranding';

// const FALLBACK_DEFAULTS: Branding = {
//     logoUrl: '',
//     faviconUrl: '',
//     primaryColor: '#2563EB',
//     secondaryColor: '#1E293B',
//     fontFamily: 'Inter',
// };

// const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
// const isUrlOk = (v: string) => v === '' || v.startsWith('/') || /^https?:\/\/.+/i.test(v);

// const fieldSx = {
//     '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: '#f8f9fa' },
// };
// const cardSx = {
//     p: 3,
//     borderRadius: 2,
//     boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
// };

// const SectionHeader = ({
//     icon,
//     title,
//     subtitle,
//     action,
// }: {
//     icon: React.ReactNode;
//     title: string;
//     subtitle: string;
//     action?: React.ReactNode;
// }) => (
//     <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2.5, gap: 2 }}>
//         <Box sx={{ display: 'flex', gap: 1.5 }}>
//             <Box
//                 sx={{
//                     width: 36,
//                     height: 36,
//                     borderRadius: 1.5,
//                     bgcolor: '#f0f0f0',
//                     color: '#0f2027',
//                     display: 'flex',
//                     alignItems: 'center',
//                     justifyContent: 'center',
//                     flexShrink: 0,
//                 }}
//             >
//                 {icon}
//             </Box>
//             <Box>
//                 <Typography fontWeight={600} color="#0f2027" sx={{ lineHeight: 1.3 }}>
//                     {title}
//                 </Typography>
//                 <Typography variant="body2" color="text.secondary">
//                     {subtitle}
//                 </Typography>
//             </Box>
//         </Box>
//         {action}
//     </Box>
// );

// const ImageBox = ({ url, size, fallback }: { url: string; size: number; fallback: string }) => (
//     <Box
//         sx={{
//             width: size,
//             height: size,
//             borderRadius: 1.5,
//             border: '1px dashed #d0d0d0',
//             bgcolor: '#f8f9fa',
//             display: 'flex',
//             alignItems: 'center',
//             justifyContent: 'center',
//             overflow: 'hidden',
//             flexShrink: 0,
//             color: '#9a9a9a',
//             fontSize: 11,
//             textAlign: 'center',
//         }}
//     >
//         {url && isUrlOk(url) ? (
//             <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
//         ) : (
//             fallback
//         )}
//     </Box>
// );

// const AdminBrandingPage = () => {
//     const { primary } = useTheme().palette;
//     const queryClient = useQueryClient();

//     const [name, setName] = useState('');
//     const [form, setForm] = useState<Branding>(FALLBACK_DEFAULTS);
//     const [snackbar, setSnackbar] = useState({
//         open: false,
//         message: '',
//         severity: 'success' as 'success' | 'error',
//     });

//     const { data: response, isLoading, isError } = useQuery<BrandingResponse>({
//         queryKey: ['branding'],
//         queryFn: () => brandingService.getBranding(),
//     });

//     const saved = response?.data;
//     useEffect(() => {
//         if (saved) {
//             setName(saved.name);
//             setForm(saved.branding);
//         }
//     }, [saved]);

//     const setField = (key: keyof Branding, value: string) =>
//         setForm((prev) => ({ ...prev, [key]: value }));

//     const nameError = name.trim().length < 2 || name.trim().length > 100;
//     const colorsError = !HEX_REGEX.test(form.primaryColor) || !HEX_REGEX.test(form.secondaryColor);
//     const urlsError = !isUrlOk(form.logoUrl) || !isUrlOk(form.faviconUrl);
//     const hasError = nameError || colorsError || urlsError;

//     const isDirty = useMemo(() => {
//         if (!saved) return false;
//         return (
//             name.trim() !== saved.name ||
//             (Object.keys(form) as (keyof Branding)[]).some((k) => form[k] !== saved.branding[k])
//         );
//     }, [name, form, saved]);

//     const showSnackbar = (message: string, severity: 'success' | 'error') =>
//         setSnackbar({ open: true, message, severity });

//     const updateMutation = useMutation({
//         mutationFn: () => brandingService.updateBranding({ name: name.trim(), branding: form }),
//         onSuccess: () => {
//             showSnackbar('Branding updated successfully', 'success');
//             queryClient.invalidateQueries({ queryKey: ['branding'] });
//             window.location.reload();
//         },
//         onError: (err: any) =>
//             showSnackbar(err?.response?.data?.message || 'Failed to update branding', 'error'),
//     });

//     const handleDiscard = () => {
//         if (saved) {
//             setName(saved.name);
//             setForm(saved.branding);
//         }
//     };

//     if (isLoading) {
//         return (
//             <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
//                 <CircularProgress size={50} sx={{ color: '#0f2027' }} />
//             </Box>
//         );
//     }

//     if (isError || !saved) {
//         return (
//             <Container maxWidth={false} disableGutters>
//                 <Alert severity="error">Failed to load branding settings. Please refresh the page.</Alert>
//             </Container>
//         );
//     }

//     const displayName = name.trim() || 'Your Institute';

//     return (
//         <Box sx={{ minHeight: '100vh' }}>
//             <Container maxWidth={false} disableGutters>
//                 <Box
//                     sx={{
//                         display: 'flex',
//                         justifyContent: 'space-between',
//                         alignItems: 'center',
//                         flexWrap: 'wrap',
//                         gap: 2,
//                         mb: 3,
//                     }}
//                 >
//                     <Box>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
//                             <PageTitle title="Branding" />
//                             {isDirty && (
//                                 <Chip
//                                     label="Unsaved changes"
//                                     size="small"
//                                     sx={{ bgcolor: '#fff4e5', color: '#b25e00', fontWeight: 500, height: 24 }}
//                                 />
//                             )}
//                         </Box>
//                         <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
//                             Customize how your institute looks to students and staff
//                         </Typography>
//                     </Box>

//                     <Box sx={{ display: 'flex', gap: 1.5 }}>
//                         <Button
//                             variant="outlined"
//                             onClick={handleDiscard}
//                             disabled={!isDirty || updateMutation.isPending}
//                             sx={{
//                                 textTransform: 'none',
//                                 borderRadius: 1.5,
//                                 fontWeight: 600,
//                                 px: 3,
//                                 py: 1.2,
//                                 color: '#0f2027',
//                                 borderColor: '#d0d0d0',
//                                 '&:hover': { borderColor: '#0f2027', bgcolor: 'transparent' },
//                             }}
//                         >
//                             Discard
//                         </Button>
//                         <Button
//                             variant="contained"
//                             startIcon={
//                                 updateMutation.isPending ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />
//                             }
//                             onClick={() => updateMutation.mutate()}
//                             disabled={!isDirty || hasError || updateMutation.isPending}
//                             sx={{
//                                 bgcolor: 'primary.main',
//                                 color: 'white',
//                                 '&:hover': { bgcolor: 'primary.light' },
//                                 fontWeight: 600,
//                                 px: 3,
//                                 py: 1.2,
//                                 borderRadius: 1.5,
//                                 textTransform: 'none',
//                                 boxShadow: 'none',
//                             }}
//                         >
//                             Save Changes
//                         </Button>
//                     </Box>
//                 </Box>

//                 <Box
//                     sx={{
//                         display: 'grid',
//                         gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 5fr) minmax(0, 6fr)' },
//                         gap: 3,
//                         alignItems: 'start',
//                     }}
//                 >
//                     <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
//                         <Paper sx={cardSx}>
//                             <SectionHeader
//                                 icon={<BadgeOutlinedIcon fontSize="small" />}
//                                 title="Institute Name"
//                                 subtitle="Shown on your website, login page and emails"
//                             />
//                             <TextField
//                                 label="Display Name"
//                                 value={name}
//                                 onChange={(e) => setName(e.target.value)}
//                                 fullWidth
//                                 size="small"
//                                 error={nameError}
//                                 helperText={
//                                     nameError
//                                         ? 'Name must be between 2 and 100 characters'
//                                         : 'Only the display name changes. Your legal name is not affected.'
//                                 }
//                                 sx={fieldSx}
//                             />
//                             <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
//                                 <Tooltip title="Cannot be changed here" arrow>
//                                     <Chip size="small" variant="outlined" label={`Slug: ${saved.slug}`} sx={{ borderColor: '#e0e0e0' }} />
//                                 </Tooltip>
//                                 <Tooltip title="Cannot be changed here" arrow>
//                                     <Chip
//                                         size="small"
//                                         variant="outlined"
//                                         label={`Subdomain: ${saved.subdomain}`}
//                                         sx={{ borderColor: '#e0e0e0' }}
//                                     />
//                                 </Tooltip>
//                             </Box>
//                         </Paper>

//                         <Paper sx={cardSx}>
//                             <SectionHeader
//                                 icon={<ImageOutlinedIcon fontSize="small" />}
//                                 title="Logo & Favicon"
//                                 subtitle="Paste a link to your image. Square images work best."
//                             />
//                             <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
//                                 <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
//                                     <ImageBox url={form.logoUrl} size={72} fallback="No logo" />
//                                     <TextField
//                                         label="Logo URL"
//                                         value={form.logoUrl}
//                                         onChange={(e) => setField('logoUrl', e.target.value)}
//                                         fullWidth
//                                         size="small"
//                                         placeholder="https://..."
//                                         error={!isUrlOk(form.logoUrl)}
//                                         helperText={
//                                             !isUrlOk(form.logoUrl)
//                                                 ? 'Enter a valid http(s) URL or a path starting with /'
//                                                 : 'Shown in the navbar and login page'
//                                         }
//                                         sx={fieldSx}
//                                     />
//                                 </Box>
//                                 <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
//                                     <ImageBox url={form.faviconUrl} size={72} fallback="No favicon" />
//                                     <TextField
//                                         label="Favicon URL"
//                                         value={form.faviconUrl}
//                                         onChange={(e) => setField('faviconUrl', e.target.value)}
//                                         fullWidth
//                                         size="small"
//                                         placeholder="https://..."
//                                         error={!isUrlOk(form.faviconUrl)}
//                                         helperText={
//                                             !isUrlOk(form.faviconUrl)
//                                                 ? 'Enter a valid http(s) URL or a path starting with /'
//                                                 : 'The small icon in the browser tab'
//                                         }
//                                         sx={fieldSx}
//                                     />
//                                 </Box>
//                             </Box>
//                         </Paper>

//                     </Box>

//                     <Paper
//                         sx={{
//                             borderRadius: 2,
//                             boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
//                             overflow: 'hidden',
//                             position: { lg: 'sticky' },
//                             top: { lg: 24 },
//                         }}
//                     >
//                         <Box
//                             sx={{
//                                 px: 3,
//                                 py: 2,
//                                 bgcolor: '#f8f9fa',
//                                 borderBottom: '1px solid #f0f0f0',
//                                 display: 'flex',
//                                 alignItems: 'center',
//                                 gap: 1,
//                             }}
//                         >
//                             <VisibilityOutlinedIcon fontSize="small" sx={{ color: '#666' }} />
//                             <Typography fontWeight={600} color="#0f2027">
//                                 Live Preview
//                             </Typography>
//                             <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
//                                 Nothing is saved until you click Save Changes
//                             </Typography>
//                         </Box>

//                         <Box sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#eef0f3' }}>
//                             <Box
//                                 sx={{
//                                     borderRadius: 2,
//                                     overflow: 'hidden',
//                                     border: '1px solid #dcdfe4',
//                                     bgcolor: 'white',
//                                                                         boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
//                                 }}
//                             >
//                                 <Box sx={{ bgcolor: '#dfe2e6', px: 1.5, pt: 1, display: 'flex', alignItems: 'flex-end', gap: 1 }}>
//                                     <Box sx={{ display: 'flex', gap: 0.6, pb: 1, pr: 1 }}>
//                                         {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
//                                             <Box key={c} sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: c }} />
//                                         ))}
//                                     </Box>
//                                     <Box
//                                         sx={{
//                                             bgcolor: 'white',
//                                             px: 1.5,
//                                             py: 0.75,
//                                             borderTopLeftRadius: 8,
//                                             borderTopRightRadius: 8,
//                                             display: 'flex',
//                                             alignItems: 'center',
//                                             gap: 1,
//                                             maxWidth: 220,
//                                         }}
//                                     >
//                                         {form.faviconUrl && isUrlOk(form.faviconUrl) ? (
//                                             <img src={form.faviconUrl} alt="" style={{ width: 14, height: 14, objectFit: 'contain' }} />
//                                         ) : (
//                                             <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: primary.main }} />
//                                         )}
//                                         <Typography noWrap sx={{ fontSize: 12, color: '#333' }}>
//                                             {displayName}
//                                         </Typography>
//                                     </Box>
//                                 </Box>

//                                 <Box
//                                     sx={{
//                                         bgcolor: primary.main,
//                                         color: 'white',
//                                         px: 2.5,
//                                         py: 1.5,
//                                         display: 'flex',
//                                         alignItems: 'center',
//                                         justifyContent: 'space-between',
//                                         gap: 2,
//                                     }}
//                                 >
//                                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
//                                         {form.logoUrl && isUrlOk(form.logoUrl) ? (
//                                             <img src={form.logoUrl} alt="logo" style={{ height: 30, maxWidth: 90, objectFit: 'contain' }} />
//                                         ) : (
//                                             <Box
//                                                 sx={{
//                                                     width: 30,
//                                                     height: 30,
//                                                     borderRadius: 1,
//                                                     bgcolor: primary.main,
//                                                     display: 'flex',
//                                                     alignItems: 'center',
//                                                     justifyContent: 'center',
//                                                     fontWeight: 700,
//                                                     fontSize: 14,
//                                                     flexShrink: 0,
//                                                 }}
//                                             >
//                                                 {displayName.charAt(0).toUpperCase()}
//                                             </Box>
//                                         )}
//                                         <Typography noWrap sx={{ fontWeight: 600, fontSize: 16 }}>
//                                             {displayName}
//                                         </Typography>
//                                     </Box>
//                                     <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 2.5, fontSize: 13, opacity: 0.85 }}>
//                                         <span>Dashboard</span>
//                                         <span>Tests</span>
//                                         <span>Notices</span>
//                                     </Box>
//                                 </Box>

//                                 <Box sx={{ p: 3, borderBottom: '1px solid #f0f0f0' }}>
//                                     <Typography
//                                         sx={{ fontWeight: 700, fontSize: 22, color: primary.main, mb: 0.5 }}
//                                     >
//                                         Welcome to {displayName}
//                                     </Typography>
//                                     <Typography sx={{ fontSize: 14, color: '#666', mb: 2.5 }}>
//                                         This is how headings, buttons and text will look to your students.
//                                     </Typography>
//                                     <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
//                                         <Box
//                                             sx={{
//                                                 bgcolor: primary.main,
//                                                 color: 'white',
//                                                 px: 2.5,
//                                                 py: 1,
//                                                 borderRadius: 1.5,
//                                                 fontSize: 14,
//                                                 fontWeight: 600,
//                                             }}
//                                         >
//                                             Start Test
//                                         </Box>
//                                         <Box
//                                             sx={{
//                                                 border: `1.5px solid ${primary.main}`,
//                                                 color: primary.main,
//                                                 px: 2.5,
//                                                 py: 1,
//                                                 borderRadius: 1.5,
//                                                 fontSize: 14,
//                                                 fontWeight: 600,
//                                             }}
//                                         >
//                                             View Results
//                                         </Box>
//                                     </Box>
//                                 </Box>

//                                 <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 1.5, bgcolor: '#fafbfc' }}>
//                                     <Box
//                                         sx={{
//                                             bgcolor: 'white',
//                                             border: '1px solid #eee',
//                                             borderLeft: `4px solid ${primary.main}`,
//                                             borderRadius: 1.5,
//                                             p: 2,
//                                         }}
//                                     >
//                                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
//                                             <Typography sx={{ fontWeight: 600, fontSize: 14, color: primary.main }}>
//                                                 Class Schedule Update
//                                             </Typography>
//                                             <Box
//                                                 sx={{
//                                                     fontSize: 11,
//                                                     px: 1,
//                                                     py: '1px',
//                                                     borderRadius: 10,
//                                                     bgcolor: 'rgba(255,215,0,0.25)',
//                                                     color: primary.main,
//                                                     fontWeight: 600,
//                                                 }}
//                                             >
//                                                 Important
//                                             </Box>
//                                         </Box>
//                                         <Typography sx={{ fontSize: 13, color: '#777' }}>
//                                             Tomorrow's classes will begin at 9:00 AM sharp.
//                                         </Typography>
//                                     </Box>

//                                     <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
//                                         {[
//                                             { label: 'Tests Taken', value: '24' },
//                                             { label: 'Avg. Score', value: '78%' },
//                                         ].map((s) => (
//                                             <Box key={s.label} sx={{ bgcolor: 'white', border: '1px solid #eee', borderRadius: 1.5, p: 2 }}>
//                                                 <Typography sx={{ fontSize: 12, color: '#888' }}>{s.label}</Typography>
//                                                 <Typography sx={{ fontSize: 24, fontWeight: 700, color: primary.main }}>
//                                                     {s.value}
//                                                 </Typography>
//                                             </Box>
//                                         ))}
//                                     </Box>
//                                 </Box>
//                             </Box>
//                         </Box>
//                     </Paper>
//                 </Box>

//                 <Snackbar
//                     open={snackbar.open}
//                     autoHideDuration={6000}
//                     onClose={() => setSnackbar({ ...snackbar, open: false })}
//                     anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
//                 >
//                     <Alert
//                         severity={snackbar.severity}
//                         onClose={() => setSnackbar({ ...snackbar, open: false })}
//                         sx={{ boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
//                     >
//                         {snackbar.message}
//                     </Alert>
//                 </Snackbar>
//             </Container>
//         </Box>
//     );
// };

// export default AdminBrandingPage;



import PageTitle from '../../PageTitle';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Container,
    useTheme,
    Box,
    Typography,
    Button,
    CircularProgress,
    Alert,
    Snackbar,
    Paper,
    TextField,
    Chip,
    Tooltip,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import UploadOutlinedIcon from '@mui/icons-material/UploadOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import type { Branding, BrandingResponse } from './types';
import { brandingService } from './services/adminBranding';

const FALLBACK_DEFAULTS: Branding = {
    logoUrl: '',
    logoPublicId: '',
    faviconUrl: '',
    faviconPublicId: '',
    primaryColor: '#2563EB',
    secondaryColor: '#1E293B',
    fontFamily: 'Inter',
};

const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const isUrlOk = (v: string) => v === '' || v.startsWith('/') || /^https?:\/\/.+/i.test(v);

const fieldSx = {
    '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: '#f8f9fa' },
};
const cardSx = {
    p: 3,
    borderRadius: 2,
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
};

const SectionHeader = ({
    icon,
    title,
    subtitle,
    action,
}: {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    action?: React.ReactNode;
}) => (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2.5, gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box
                sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 1.5,
                    bgcolor: '#f0f0f0',
                    color: '#0f2027',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                }}
            >
                {icon}
            </Box>
            <Box>
                <Typography fontWeight={600} color="#0f2027" sx={{ lineHeight: 1.3 }}>
                    {title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    {subtitle}
                </Typography>
            </Box>
        </Box>
        {action}
    </Box>
);

const ImageBox = ({ url, size, fallback }: { url: string; size: number; fallback: string }) => (
    <Box
        sx={{
            width: size,
            height: size,
            borderRadius: 1.5,
            border: '1px dashed #d0d0d0',
            bgcolor: '#f8f9fa',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0,
            color: '#9a9a9a',
            fontSize: 11,
            textAlign: 'center',
        }}
    >
        {url && isUrlOk(url) ? (
            <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : (
            fallback
        )}
    </Box>
);

const AdminBrandingPage = () => {
    const { primary } = useTheme().palette;
    const queryClient = useQueryClient();

    const [name, setName] = useState('');
    const [form, setForm] = useState<Branding>(FALLBACK_DEFAULTS);
    const [uploadingTarget, setUploadingTarget] = useState<'logo' | 'favicon' | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [snackbar, setSnackbar] = useState({
        open: false,
        message: '',
        severity: 'success' as 'success' | 'error',
    });

    const { data: response, isLoading, isError } = useQuery<BrandingResponse>({
        queryKey: ['branding'],
        queryFn: () => brandingService.getBranding(),
    });

    const saved = response?.data;
    useEffect(() => {
        if (saved) {
            setName(saved.name);
            setForm({
                ...FALLBACK_DEFAULTS,
                ...saved.branding,
            });
        }
    }, [saved]);

    const nameError = name.trim().length < 2 || name.trim().length > 100;
    const colorsError = !HEX_REGEX.test(form.primaryColor) || !HEX_REGEX.test(form.secondaryColor);
    const urlsError = !isUrlOk(form.logoUrl) || !isUrlOk(form.faviconUrl);
    const hasError = nameError || colorsError || urlsError;

    const isDirty = useMemo(() => {
        if (!saved) return false;
        const mergedSaved = { ...FALLBACK_DEFAULTS, ...saved.branding };
        return (
            name.trim() !== saved.name ||
            (Object.keys(form) as (keyof Branding)[]).some((k) => form[k] !== mergedSaved[k])
        );
    }, [name, form, saved]);

    const showSnackbar = (message: string, severity: 'success' | 'error') =>
        setSnackbar({ open: true, message, severity });

    const handleImageUpload = async (target: 'logo' | 'favicon', file: File) => {
        if (!file.type.startsWith('image/')) {
            showSnackbar('Please select a valid image file', 'error');
            return;
        }

        const previousUrl = target === 'logo' ? form.logoUrl : form.faviconUrl;
        const previousPublicId = target === 'logo' ? form.logoPublicId : form.faviconPublicId;

        setUploadingTarget(target);
        setUploadProgress(0);

        try {
            const uploaded = await brandingService.uploadBrandingImage(file, {
                target,
                previousUrl,
                previousPublicId,
                onProgress: setUploadProgress,
            });

            setForm((prev) =>
                target === 'logo'
                    ? { ...prev, logoUrl: uploaded.url, logoPublicId: uploaded.publicId }
                    : { ...prev, faviconUrl: uploaded.url, faviconPublicId: uploaded.publicId }
            );
            showSnackbar(`${target === 'logo' ? 'Logo' : 'Favicon'} uploaded`, 'success');
        } catch (err: any) {
            showSnackbar(err?.response?.data?.message || 'Upload failed', 'error');
        } finally {
            setUploadingTarget(null);
            setUploadProgress(0);
        }
    };

    const handleImageRemove = async (target: 'logo' | 'favicon') => {
        const url = target === 'logo' ? form.logoUrl : form.faviconUrl;
        const publicId = target === 'logo' ? form.logoPublicId : form.faviconPublicId;

        setUploadingTarget(target);
        try {
            if (publicId || url) {
                await brandingService.deleteBrandingImage({ publicId, url });
            }
            setForm((prev) =>
                target === 'logo'
                    ? { ...prev, logoUrl: '', logoPublicId: '' }
                    : { ...prev, faviconUrl: '', faviconPublicId: '' }
            );
            showSnackbar(`${target === 'logo' ? 'Logo' : 'Favicon'} removed`, 'success');
        } catch (err: any) {
            showSnackbar(err?.response?.data?.message || 'Failed to remove image', 'error');
        } finally {
            setUploadingTarget(null);
        }
    };

    const updateMutation = useMutation({
        mutationFn: () => brandingService.updateBranding({ name: name.trim(), branding: form }),
        onSuccess: (updatedResponse: any) => {
            if (updatedResponse?.data?.branding) {
                setForm({ ...FALLBACK_DEFAULTS, ...updatedResponse.data.branding });
                setName(updatedResponse.data.name ?? name.trim());
            }
            showSnackbar('Branding updated successfully', 'success');
            queryClient.invalidateQueries({ queryKey: ['branding'] });
        },
        onError: (err: any) =>
            showSnackbar(err?.response?.data?.message || 'Failed to update branding', 'error'),
    });

    const handleDiscard = () => {
        if (saved) {
            setName(saved.name);
            setForm({ ...FALLBACK_DEFAULTS, ...saved.branding });
        }
    };

    if (isLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                <CircularProgress size={50} sx={{ color: '#0f2027' }} />
            </Box>
        );
    }

    if (isError || !saved) {
        return (
            <Container maxWidth={false} disableGutters>
                <Alert severity="error">Failed to load branding settings. Please refresh the page.</Alert>
            </Container>
        );
    }

    const displayName = name.trim() || 'Your Institute';

    return (
        <Box sx={{ minHeight: '100vh' }}>
            <Container maxWidth={false} disableGutters>
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2,
                        mb: 3,
                    }}
                >
                    <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <PageTitle title="Branding" />
                            {isDirty && (
                                <Chip
                                    label="Unsaved changes"
                                    size="small"
                                    sx={{ bgcolor: '#fff4e5', color: '#b25e00', fontWeight: 500, height: 24 }}
                                />
                            )}
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Customize how your institute looks to students and staff
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                        <Button
                            variant="outlined"
                            onClick={handleDiscard}
                            disabled={!isDirty || uploadingTarget !== null || updateMutation.isPending}
                            sx={{
                                textTransform: 'none',
                                borderRadius: 1.5,
                                fontWeight: 600,
                                px: 3,
                                py: 1.2,
                                color: '#0f2027',
                                borderColor: '#d0d0d0',
                                '&:hover': { borderColor: '#0f2027', bgcolor: 'transparent' },
                            }}
                        >
                            Discard
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={
                                updateMutation.isPending ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />
                            }
                            onClick={() => updateMutation.mutate()}
                            disabled={!isDirty || hasError || uploadingTarget !== null || updateMutation.isPending}
                            sx={{
                                bgcolor: 'primary.main',
                                color: 'white',
                                '&:hover': { bgcolor: 'primary.light' },
                                fontWeight: 600,
                                px: 3,
                                py: 1.2,
                                borderRadius: 1.5,
                                textTransform: 'none',
                                boxShadow: 'none',
                            }}
                        >
                            Save Changes
                        </Button>
                    </Box>
                </Box>

                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 5fr) minmax(0, 6fr)' },
                        gap: 3,
                        alignItems: 'start',
                    }}
                >
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <Paper sx={cardSx}>
                            <SectionHeader
                                icon={<BadgeOutlinedIcon fontSize="small" />}
                                title="Institute Name"
                                subtitle="Shown on your website, login page and emails"
                            />
                            <TextField
                                label="Display Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                fullWidth
                                size="small"
                                error={nameError}
                                helperText={
                                    nameError
                                        ? 'Name must be between 2 and 100 characters'
                                        : 'Only the display name changes. Your legal name is not affected.'
                                }
                                sx={fieldSx}
                            />
                            <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                                <Tooltip title="Cannot be changed here" arrow>
                                    <Chip size="small" variant="outlined" label={`Slug: ${saved.slug}`} sx={{ borderColor: '#e0e0e0' }} />
                                </Tooltip>
                                <Tooltip title="Cannot be changed here" arrow>
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        label={`Subdomain: ${saved.subdomain}`}
                                        sx={{ borderColor: '#e0e0e0' }}
                                    />
                                </Tooltip>
                            </Box>
                        </Paper>

                        <Paper sx={cardSx}>
                            <SectionHeader
                                icon={<ImageOutlinedIcon fontSize="small" />}
                                title="Logo & Favicon"
                                subtitle="Upload images directly to Cloudinary. Square images work best."
                            />
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                {(
                                    [
                                        {
                                            target: 'logo' as const,
                                            label: 'Logo',
                                            url: form.logoUrl,
                                            fallback: 'No logo',
                                            hint: 'Shown in the navbar and login page',
                                        },
                                        {
                                            target: 'favicon' as const,
                                            label: 'Favicon',
                                            url: form.faviconUrl,
                                            fallback: 'No favicon',
                                            hint: 'The small icon in the browser tab',
                                        },
                                    ]
                                ).map(({ target, label, url, fallback, hint }) => {
                                    const isBusy = uploadingTarget === target;
                                    return (
                                        <Box key={target} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                            <ImageBox url={url} size={72} fallback={fallback} />
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography fontWeight={500} variant="body2" color="#0f2027">
                                                    {label}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                                                    {isBusy ? `Uploading... ${uploadProgress}%` : hint}
                                                </Typography>
                                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                                    <Button
                                                        component="label"
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={
                                                            isBusy ? (
                                                                <CircularProgress size={14} />
                                                            ) : (
                                                                <UploadOutlinedIcon fontSize="small" />
                                                            )
                                                        }
                                                        disabled={uploadingTarget !== null || updateMutation.isPending}
                                                        sx={{ textTransform: 'none', borderRadius: 1.5 }}
                                                    >
                                                        {url ? 'Replace' : 'Upload'}
                                                        <input
                                                            type="file"
                                                            hidden
                                                            accept="image/*"
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0];
                                                                if (file) void handleImageUpload(target, file);
                                                                e.currentTarget.value = '';
                                                            }}
                                                        />
                                                    </Button>
                                                    {url && (
                                                        <Button
                                                            size="small"
                                                            color="error"
                                                            variant="text"
                                                            startIcon={<DeleteOutlineIcon fontSize="small" />}
                                                            disabled={uploadingTarget !== null || updateMutation.isPending}
                                                            onClick={() => void handleImageRemove(target)}
                                                            sx={{ textTransform: 'none', borderRadius: 1.5 }}
                                                        >
                                                            Remove
                                                        </Button>
                                                    )}
                                                </Box>
                                            </Box>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Paper>
                    </Box>

                    <Paper
                        sx={{
                            borderRadius: 2,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                            overflow: 'hidden',
                            position: { lg: 'sticky' },
                            top: { lg: 24 },
                        }}
                    >
                        <Box
                            sx={{
                                px: 3,
                                py: 2,
                                bgcolor: '#f8f9fa',
                                borderBottom: '1px solid #f0f0f0',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                            }}
                        >
                            <VisibilityOutlinedIcon fontSize="small" sx={{ color: '#666' }} />
                            <Typography fontWeight={600} color="#0f2027">
                                Live Preview
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                                Nothing is saved until you click Save Changes
                            </Typography>
                        </Box>

                        <Box sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#eef0f3' }}>
                            <Box
                                sx={{
                                    borderRadius: 2,
                                    overflow: 'hidden',
                                    border: '1px solid #dcdfe4',
                                    bgcolor: 'white',
                                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                                }}
                            >
                                <Box sx={{ bgcolor: '#dfe2e6', px: 1.5, pt: 1, display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                                    <Box sx={{ display: 'flex', gap: 0.6, pb: 1, pr: 1 }}>
                                        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
                                            <Box key={c} sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: c }} />
                                        ))}
                                    </Box>
                                    <Box
                                        sx={{
                                            bgcolor: 'white',
                                            px: 1.5,
                                            py: 0.75,
                                            borderTopLeftRadius: 8,
                                            borderTopRightRadius: 8,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            maxWidth: 220,
                                        }}
                                    >
                                        {form.faviconUrl && isUrlOk(form.faviconUrl) ? (
                                            <img src={form.faviconUrl} alt="" style={{ width: 14, height: 14, objectFit: 'contain' }} />
                                        ) : (
                                            <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: primary.main }} />
                                        )}
                                        <Typography noWrap sx={{ fontSize: 12, color: '#333' }}>
                                            {displayName}
                                        </Typography>
                                    </Box>
                                </Box>

                                <Box
                                    sx={{
                                        bgcolor: primary.main,
                                        color: 'white',
                                        px: 2.5,
                                        py: 1.5,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 2,
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                        {form.logoUrl && isUrlOk(form.logoUrl) ? (
                                            <img src={form.logoUrl} alt="logo" style={{ height: 30, maxWidth: 90, objectFit: 'contain' }} />
                                        ) : (
                                            <Box
                                                sx={{
                                                    width: 30,
                                                    height: 30,
                                                    borderRadius: 1,
                                                    bgcolor: primary.main,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontWeight: 700,
                                                    fontSize: 14,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {displayName.charAt(0).toUpperCase()}
                                            </Box>
                                        )}
                                        <Typography noWrap sx={{ fontWeight: 600, fontSize: 16 }}>
                                            {displayName}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 2.5, fontSize: 13, opacity: 0.85 }}>
                                        <span>Dashboard</span>
                                        <span>Tests</span>
                                        <span>Notices</span>
                                    </Box>
                                </Box>

                                <Box sx={{ p: 3, borderBottom: '1px solid #f0f0f0' }}>
                                    <Typography
                                        sx={{ fontWeight: 700, fontSize: 22, color: primary.main, mb: 0.5 }}
                                    >
                                        Welcome to {displayName}
                                    </Typography>
                                    <Typography sx={{ fontSize: 14, color: '#666', mb: 2.5 }}>
                                        This is how headings, buttons and text will look to your students.
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                                        <Box
                                            sx={{
                                                bgcolor: primary.main,
                                                color: 'white',
                                                px: 2.5,
                                                py: 1,
                                                borderRadius: 1.5,
                                                fontSize: 14,
                                                fontWeight: 600,
                                            }}
                                        >
                                            Start Test
                                        </Box>
                                        <Box
                                            sx={{
                                                border: `1.5px solid ${primary.main}`,
                                                color: primary.main,
                                                px: 2.5,
                                                py: 1,
                                                borderRadius: 1.5,
                                                fontSize: 14,
                                                fontWeight: 600,
                                            }}
                                        >
                                            View Results
                                        </Box>
                                    </Box>
                                </Box>

                                <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 1.5, bgcolor: '#fafbfc' }}>
                                    <Box
                                        sx={{
                                            bgcolor: 'white',
                                            border: '1px solid #eee',
                                            borderLeft: `4px solid ${primary.main}`,
                                            borderRadius: 1.5,
                                            p: 2,
                                        }}
                                    >
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                            <Typography sx={{ fontWeight: 600, fontSize: 14, color: primary.main }}>
                                                Class Schedule Update
                                            </Typography>
                                            <Box
                                                sx={{
                                                    fontSize: 11,
                                                    px: 1,
                                                    py: '1px',
                                                    borderRadius: 10,
                                                    bgcolor: 'rgba(255,215,0,0.25)',
                                                    color: primary.main,
                                                    fontWeight: 600,
                                                }}
                                            >
                                                Important
                                            </Box>
                                        </Box>
                                        <Typography sx={{ fontSize: 13, color: '#777' }}>
                                            Tomorrow's classes will begin at 9:00 AM sharp.
                                        </Typography>
                                    </Box>

                                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                                        {[
                                            { label: 'Tests Taken', value: '24' },
                                            { label: 'Avg. Score', value: '78%' },
                                        ].map((s) => (
                                            <Box key={s.label} sx={{ bgcolor: 'white', border: '1px solid #eee', borderRadius: 1.5, p: 2 }}>
                                                <Typography sx={{ fontSize: 12, color: '#888' }}>{s.label}</Typography>
                                                <Typography sx={{ fontSize: 24, fontWeight: 700, color: primary.main }}>
                                                    {s.value}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </Box>
                            </Box>
                        </Box>
                    </Paper>
                </Box>

                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={6000}
                    onClose={() => setSnackbar({ ...snackbar, open: false })}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                >
                    <Alert
                        severity={snackbar.severity}
                        onClose={() => setSnackbar({ ...snackbar, open: false })}
                        sx={{ boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
                    >
                        {snackbar.message}
                    </Alert>
                </Snackbar>
            </Container>
        </Box>
    );
};

export default AdminBrandingPage;