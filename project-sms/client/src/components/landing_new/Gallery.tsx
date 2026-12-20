import { useRef, useState } from 'react'
import { Box, ButtonBase, Dialog, IconButton, Typography, useMediaQuery, useTheme } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos'
import Section, { SectionHeading } from './Section'
import { INK } from './site'

interface GalleryImage {
    url: string
    publicId?: string
}

interface GalleryProps {
    data?: GalleryImage[]
    orgName?: string
}

/**
 * Size of each photo as [columns, rows], so that any number of photos fills the block with no gaps.
 * Three columns: one big photo with two beside it, then a row of three, and again.
 * Two columns (phones): a wide first photo, then pairs.
 */
function tileSize(i: number, total: number, columns: 2 | 3): [number, number] {
    if (columns === 2) return i === 0 || (i === total - 1 && total % 2 === 0) ? [2, 1] : [1, 1]
    const place = i % 6
    const left = total - (i - place) // photos in this group of six, counted from its first
    if (left === 1) return [3, 2]
    if (left === 2) return place === 0 ? [2, 1] : [1, 1]
    if (place === 0) return [2, 2]
    if (left === 4 && place === 3) return [3, 1]
    if (left === 5 && place === 3) return [2, 1]
    return [1, 1]
}

export default function Gallery({ data, orgName }: GalleryProps) {
    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
    const touchStartX = useRef(0)
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

    if (!data || data.length === 0) return null

    const handlePrev = () => {
        if (lightboxIdx === null) return
        setLightboxIdx(lightboxIdx === 0 ? data.length - 1 : lightboxIdx - 1)
    }

    const handleNext = () => {
        if (lightboxIdx === null) return
        setLightboxIdx(lightboxIdx === data.length - 1 ? 0 : lightboxIdx + 1)
    }

    // Swipe support for mobile lightbox
    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0].clientX
    }
    const handleTouchEnd = (e: React.TouchEvent) => {
        const diff = touchStartX.current - e.changedTouches[0].clientX
        if (Math.abs(diff) > 50) {
            if (diff > 0) handleNext()
            else handlePrev()
        }
    }

    const columns = isMobile ? 2 : 3

    return (
        <Section id="gallery">
            <SectionHeading title={`Life at ${orgName || 'our institute'}`} />
            <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: { xs: '38vw', sm: 230, md: 270 }, gap: { xs: 1, sm: 2 } }}>
                {data.map((img, i) => {
                    const [w, h] = tileSize(i, data.length, columns)
                    return (
                        <ButtonBase
                            key={i}
                            aria-label={`Open photo ${i + 1} of ${data.length}`}
                            onClick={() => setLightboxIdx(i)}
                            sx={{
                                gridColumn: `span ${w}`, gridRow: `span ${h}`, borderRadius: { xs: '12px', sm: '20px' }, overflow: 'hidden', bgcolor: '#e6eeeb',
                                '&:hover img': { transform: 'scale(1.03)' }, '&.Mui-focusVisible': { outline: `3px solid ${INK}`, outlineOffset: 3 },
                            }}
                        >
                            <Box component="img" src={img.url} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 300ms ease' }} />
                        </ButtonBase>
                    )
                })}
            </Box>

            <Dialog
                open={lightboxIdx !== null}
                onClose={() => setLightboxIdx(null)}
                maxWidth={false}
                PaperProps={{
                    sx: {
                        bgcolor: 'rgba(4,18,30,0.98)',
                        borderRadius: { xs: '12px', sm: '20px' },
                        overflow: 'hidden',
                        boxShadow: '0 40px 100px rgba(0,0,0,0.7)',
                        // Full screen feel on mobile
                        m: { xs: 1, sm: 4 },
                        maxWidth: { xs: 'calc(100vw - 16px)', sm: '90vw' },
                        maxHeight: { xs: 'calc(100vh - 16px)', sm: '90vh' },
                        width: { xs: 'calc(100vw - 16px)', sm: 'auto' },
                    }
                }}
            >
                {lightboxIdx !== null && (
                    <Box
                        sx={{ position: 'relative', lineHeight: 0 }}
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        {/* Main image */}
                        <Box
                            component="img"
                            src={data[lightboxIdx].url}
                            alt=""
                            sx={{
                                display: 'block',
                                maxWidth: '100%',
                                maxHeight: { xs: 'calc(100vh - 80px)', sm: '85vh' },
                                width: 'auto',
                                height: 'auto',
                                objectFit: 'contain',
                                mx: 'auto',
                            }}
                        />

                        {/* Close */}
                        <IconButton
                            aria-label="Close photo"
                            onClick={() => setLightboxIdx(null)}
                            size="small"
                            sx={{
                                position: 'absolute', top: 10, right: 10,
                                bgcolor: 'rgba(11,32,33,0.75)',
                                color: '#fff',
                                '&:hover': { bgcolor: '#0b2021' },
                                borderRadius: '10px', p: { xs: 0.6, sm: 0.8 },
                            }}
                        >
                            <CloseIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                        </IconButton>

                        {/* Prev/Next — always visible on mobile as bottom bar */}
                        {data.length > 1 && (
                            <>
                                {/* Desktop arrow buttons */}
                                <IconButton
                                    aria-label="Previous photo"
                                    onClick={handlePrev}
                                    sx={{
                                        display: { xs: 'none', sm: 'flex' },
                                        position: 'absolute', left: 10,
                                        top: '50%', transform: 'translateY(-50%)',
                                        bgcolor: 'rgba(11,32,33,0.75)',
                                        color: '#fff',
                                        '&:hover': { bgcolor: '#0b2021' },
                                        borderRadius: '10px',
                                    }}
                                >
                                    <ArrowBackIosNewIcon fontSize="small" />
                                </IconButton>
                                <IconButton
                                    aria-label="Next photo"
                                    onClick={handleNext}
                                    sx={{
                                        display: { xs: 'none', sm: 'flex' },
                                        position: 'absolute', right: 10,
                                        top: '50%', transform: 'translateY(-50%)',
                                        bgcolor: 'rgba(11,32,33,0.75)',
                                        color: '#fff',
                                        '&:hover': { bgcolor: '#0b2021' },
                                        borderRadius: '10px',
                                    }}
                                >
                                    <ArrowForwardIosIcon fontSize="small" />
                                </IconButton>

                                {/* Mobile bottom nav bar */}
                                <Box sx={{
                                    display: { xs: 'flex', sm: 'none' },
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    px: 2, py: 1.5,
                                    bgcolor: 'rgba(0,0,0,0.4)',
                                }}>
                                    <IconButton aria-label="Previous photo" onClick={handlePrev} sx={{ color: '#fff', p: 1 }}>
                                        <ArrowBackIosNewIcon sx={{ fontSize: 20 }} />
                                    </IconButton>
                                    <Typography sx={{
                                        color: 'rgba(255,255,255,0.7)',
                                        fontSize: 13,
                                    }}>
                                        {lightboxIdx + 1} / {data.length}
                                    </Typography>
                                    <IconButton aria-label="Next photo" onClick={handleNext} sx={{ color: '#fff', p: 1 }}>
                                        <ArrowForwardIosIcon sx={{ fontSize: 20 }} />
                                    </IconButton>
                                </Box>
                            </>
                        )}

                        {/* Desktop counter */}
                        {data.length > 1 && (
                            <Box sx={{
                                display: { xs: 'none', sm: 'block' },
                                position: 'absolute', bottom: 12,
                                left: '50%', transform: 'translateX(-50%)',
                                bgcolor: 'rgba(11,32,33,0.75)',
                                lineHeight: 1.5,
                                color: '#fff',
                                px: 2, py: 0.4,
                                borderRadius: '20px',
                                fontSize: 12,
                            }}>
                                {lightboxIdx + 1} / {data.length}
                            </Box>
                        )}
                    </Box>
                )}
            </Dialog>
        </Section>
    )
}
