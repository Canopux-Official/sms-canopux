import { useRef, useState } from 'react'
import { Box, ButtonBase, Dialog, IconButton, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CloseIcon from '@mui/icons-material/Close'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import StarIcon from '@mui/icons-material/Star'
import { NO_IMAGE } from '../../utils/noImage'
import Section, { SectionHeading } from './Section'
import { GOLD, INK, LINE } from './site'

interface ScoreEntry {
  exam: string
  score: string
}

interface Student {
  id: number
  name: string
  scores: ScoreEntry[]
  course: string
  image: string
  bio: string
  currentStatus: string[]
  youtubeLink?: string
}

const formatYoutubeLink = (url?: string) => {
  if (!url) return ''
  try {
    const urlObj = new URL(url)
    if (url.includes('youtube.com/shorts/')) {
      const videoId = url.split('youtube.com/shorts/')[1].split('?')[0]
      return `https://www.youtube.com/embed/${videoId}`
    } else if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.substring(1)
      return `https://www.youtube.com/embed/${videoId}`
    } else if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
      const videoId = urlObj.searchParams.get('v')
      return `https://www.youtube.com/embed/${videoId}`
    }
  } catch { /* empty */ }
  return url
}

function StudentCard({ student, onSelect }: { student: Student; onSelect: () => void }) {
  const best = student.scores?.[0]
  return (
    <ButtonBase onClick={onSelect} sx={{
      display: 'block', textAlign: 'left', flex: '0 0 auto', width: { xs: '74vw', sm: 280 }, maxWidth: 300, scrollSnapAlign: 'start', borderRadius: '20px',
      '&:hover img': { transform: 'scale(1.04)' }, '&.Mui-focusVisible': { outline: `3px solid ${INK}`, outlineOffset: 3 },
    }}>
      <Box sx={{ position: 'relative', aspectRatio: '4 / 5', borderRadius: '20px', overflow: 'hidden', bgcolor: '#e6eeeb' }}>
        <Box
          component="img" src={student.image} alt="" loading="lazy"
          onError={(e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.src = NO_IMAGE }}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block', transition: 'transform 300ms ease' }}
        />
        {best && (
          <Box sx={{ position: 'absolute', left: 12, bottom: 12, px: 1.75, py: 0.75, borderRadius: '12px', bgcolor: GOLD, color: INK }}>
            <Typography sx={{ fontWeight: 700, fontStretch: '112%', fontSize: '1.5rem', lineHeight: 1.1 }}>{best.score}</Typography>
            <Typography sx={{ fontSize: '0.95rem', lineHeight: 1.2 }}>{best.exam}</Typography>
          </Box>
        )}
        {student.youtubeLink && (
          <Box sx={{ position: 'absolute', right: 12, top: 12, width: 44, height: 44, borderRadius: '50%', bgcolor: '#fff', color: INK, display: 'grid', placeItems: 'center' }}>
            <PlayArrowIcon titleAccess="Has a video" />
          </Box>
        )}
      </Box>
      <Typography sx={{ mt: 1.75, fontWeight: 700, fontSize: '1.2rem', lineHeight: 1.25 }}>{student.name}</Typography>
      <Typography sx={{ color: 'text.secondary' }}>{student.course}</Typography>
    </ButtonBase>
  )
}

export default function Results({ data }: { data?: Student[] | unknown[] }) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [isPlayingVideo, setIsPlayingVideo] = useState(false)
  const strip = useRef<HTMLDivElement>(null)
  const students = (data ?? []) as Student[]

  const handleClose = () => { setSelectedStudent(null); setIsPlayingVideo(false) }
  const slide = (direction: number) => strip.current?.scrollBy({ left: direction * 600, behavior: 'smooth' })

  return (
    <Section id="results" tone="white">
      <SectionHeading title="Student results" text="Select a student to read their story.">
        {students.length > 4 && (
          <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1 }}>
            <IconButton aria-label="Previous students" onClick={() => slide(-1)} sx={{ width: 48, height: 48, border: `1px solid ${LINE}`, color: INK }}><ArrowBackIcon /></IconButton>
            <IconButton aria-label="More students" onClick={() => slide(1)} sx={{ width: 48, height: 48, border: `1px solid ${LINE}`, color: INK }}><ArrowForwardIcon /></IconButton>
          </Box>
        )}
      </SectionHeading>
      <Box ref={strip} sx={{ display: 'flex', gap: 3, overflowX: 'auto', scrollSnapType: 'x mandatory', mx: -1, px: 1, py: 1, scrollPaddingLeft: 8, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {students.map((student, i) => (
          <StudentCard key={student.id || i} student={student} onSelect={() => setSelectedStudent(student)} />
        ))}
      </Box>

      {/* The full story */}
      <Dialog
        open={Boolean(selectedStudent)}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        scroll="body"
        PaperProps={{
          sx: {
            borderRadius: { xs: '20px', sm: '24px' },
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.12), 0 8px 24px rgba(0,0,0,0.08)',
            m: { xs: 1.5, sm: 3 },
            width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)' },
          }
        }}
        BackdropProps={{
          sx: { bgcolor: 'rgba(10, 25, 41, 0.55)', backdropFilter: 'blur(4px)' }
        }}
      >
        {selectedStudent && (
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, bgcolor: '#fff', minHeight: { sm: 480 } }}>

            {/* ── LEFT PANEL: Image / Video ── */}
            <Box sx={{
              position: 'relative',
              width: { xs: '100%', sm: 300 },
              flexShrink: 0,
              bgcolor: '#111',
              minHeight: { xs: 260, sm: 'auto' },
            }}>
              {/* Image */}
              <Box
                component="img"
                src={selectedStudent.image}
                alt={selectedStudent.name}
                onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { e.currentTarget.src = NO_IMAGE }}
                sx={{
                  width: '100%', height: '100%',
                  objectFit: 'cover', objectPosition: 'top',
                  display: 'block',
                  position: { xs: 'relative', sm: 'absolute' },
                  top: 0, left: 0,
                  minHeight: { xs: 260, sm: 'auto' },
                  opacity: isPlayingVideo ? 0 : 1,
                  transition: 'opacity 0.3s ease',
                }}
              />

              {/* Gradient overlay on image */}
              {!isPlayingVideo && (
                <Box sx={{
                  position: 'absolute', bottom: 0, left: 0, right: 0, height: '45%',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)',
                  pointerEvents: 'none',
                }} />
              )}

              {/* Video iframe */}
              {selectedStudent.youtubeLink && isPlayingVideo && (
                <Box sx={{ position: 'absolute', inset: 0, zIndex: 3 }}>
                  <iframe
                    src={`${formatYoutubeLink(selectedStudent.youtubeLink)}?autoplay=1&rel=0`}
                    title="Student Story"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                  />
                </Box>
              )}

              {/* Play button overlay */}
              {selectedStudent.youtubeLink && !isPlayingVideo && (
                <Box
                  onClick={(e) => { e.stopPropagation(); setIsPlayingVideo(true) }}
                  sx={{
                    position: 'absolute', inset: 0, zIndex: 2,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 1.5,
                    cursor: 'pointer',
                    '&:hover .play-ring': { transform: 'scale(1.07)', bgcolor: 'rgba(255,255,255,0.18)' },
                  }}
                >
                  <Box className="play-ring" sx={{
                    width: 56, height: 56, borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.12)',
                    border: '2px solid rgba(255,255,255,0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.25s ease',
                  }}>
                    <PlayArrowIcon sx={{ color: '#fff', fontSize: 28, ml: 0.4 }} />
                  </Box>
                  <Typography sx={{
                    color: 'rgba(255,255,255,0.88)',
                    fontSize: '0.78rem', fontWeight: 600,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                  }}>
                    Watch Story
                  </Typography>
                </Box>
              )}

              {/* Score badge pinned bottom-left */}
              {/* first score badge on image */}
              {!isPlayingVideo && selectedStudent.scores?.[0] && (
                <Box sx={{ position: 'absolute', bottom: 16, left: 16, zIndex: 3 }}>
                  <Box sx={{ bgcolor: '#9a6b00', borderRadius: '8px', px: 1.5, py: 0.5 }}>
                    <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1 }}>
                      {selectedStudent.scores[0].score}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
            {/* ── RIGHT PANEL: Details ── */}
            <Box sx={{
              flex: 1, display: 'flex', flexDirection: 'column',
              position: 'relative', overflow: 'hidden', bgcolor: '#fff',
            }}>
              {/* Close button */}
              <IconButton onClick={handleClose} size="small" sx={{
                position: 'absolute', top: 14, right: 14, zIndex: 10,
                color: '#546e7a', bgcolor: '#f9fafb', border: '1px solid #e5e7eb',
                borderRadius: '8px', p: 0.55,
                '&:hover': { bgcolor: '#f1f5f9', color: '#0f2027' },
                transition: 'all 0.15s ease',
              }}>
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>

              {/* TOP SECTION */}
              <Box sx={{ px: { xs: 3, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 2.5 }}>
                {/* Show all exam tags as pills */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mb: 2 }}>
                  {(selectedStudent.scores || []).map((entry, i) => (
                    <Box key={i} sx={{
                      display: 'inline-flex', alignItems: 'center', gap: 0.6,
                      bgcolor: 'rgba(154,107,0,0.06)',
                      border: '1px solid rgba(154,107,0,0.18)',
                      borderRadius: '6px', px: 1.2, py: 0.4,
                    }}>
                      <StarIcon sx={{ fontSize: 11, color: '#9a6b00' }} />
                      <Typography sx={{
                        fontSize: '0.7rem', fontWeight: 700, color: '#9a6b00',
                        letterSpacing: '0.05em',
                      }}>
                        {entry.exam}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                {/* Student name */}
                <Typography sx={{
                  fontWeight: 800,
                  fontSize: { xs: '1.65rem', sm: '1.9rem' }, color: '#0f2027',
                  lineHeight: 1.1, letterSpacing: '-0.025em', mb: 0.8, pr: 4,
                }}>
                  {selectedStudent.name}
                </Typography>
              </Box>

              <Box sx={{ height: '1px', bgcolor: '#f0f0f0', mx: { xs: 3, sm: 3.5 } }} />

              {/* SCORES STRIP — multiple scores */}
              <Box sx={{ px: { xs: 3, sm: 3.5 }, py: 2, display: 'flex', flexWrap: 'wrap', gap: 0 }}>
                {(selectedStudent.scores || []).map((entry, i, arr) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'stretch' }}>
                    <Box sx={{ pr: 2.5 }}>
                      <Typography sx={{
                        fontSize: '0.8rem', fontWeight: 700, color: '#546e7a',
                                                mb: 0.4,
                      }}>
                        {entry.exam}
                      </Typography>
                      <Typography sx={{
                        
                        fontSize: { xs: '1.3rem', sm: '1.5rem' },
                        fontWeight: 800, color: '#16a34a', lineHeight: 1,
                      }}>
                        {entry.score}
                      </Typography>
                    </Box>
                    {/* vertical divider between scores */}
                    {i < arr.length - 1 && (
                      <Box sx={{ width: '1px', bgcolor: '#f0f0f0', alignSelf: 'stretch', mr: 2.5 }} />
                    )}
                  </Box>
                ))}

                {/* Program — always last after scores */}
                {selectedStudent.scores?.length > 0 && (
                  <Box sx={{ width: '1px', bgcolor: '#f0f0f0', alignSelf: 'stretch', mr: 2.5 }} />
                )}
                <Box>
                  <Typography sx={{
                    fontSize: '0.8rem', fontWeight: 700, color: '#546e7a',
                                        mb: 0.4,
                  }}>
                    Program
                  </Typography>
                  <Typography sx={{
                    fontSize: '0.9rem',
                    fontWeight: 700, color: '#0f2027', lineHeight: 1.35,
                  }}>
                    {selectedStudent.course}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ height: '1px', bgcolor: '#f0f0f0', mx: { xs: 3, sm: 3.5 } }} />

              {/* CURRENT STATUS — multiple lines */}
              {selectedStudent.currentStatus?.length > 0 && (
                <>
                  <Box sx={{ px: { xs: 3, sm: 3.5 }, pt: 2, pb: 1.5 }}>
                    <Typography sx={{
                      fontSize: '0.8rem', fontWeight: 700, color: '#546e7a',
                                            mb: 1.2,
                    }}>
                      Current Status
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                      {selectedStudent.currentStatus.map((line, i) => (
                        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{
                            width: 6, height: 6, borderRadius: '50%',
                            bgcolor: '#9a6b00', flexShrink: 0,
                          }} />
                          <Typography sx={{
                            fontSize: '0.88rem', color: '#0f2027',
                            fontWeight: 500,
                          }}>
                            {line}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                  <Box sx={{ height: '1px', bgcolor: '#f0f0f0', mx: { xs: 3, sm: 3.5 } }} />
                </>
              )}

              {/* QUOTE BLOCK */}
              <Box sx={{
                flex: 1, px: { xs: 3, sm: 3.5 }, pt: 2.5, pb: { xs: 3, sm: 3.5 },
                display: 'flex', flexDirection: 'column', justifyContent: 'center',
              }}>
                <Typography sx={{
                  
                  fontSize: '4rem', lineHeight: 0.7, color: '#e2e8f0', mb: 1, userSelect: 'none',
                }}>
                  &ldquo;
                </Typography>
                <Typography sx={{
                  fontSize: { xs: '0.9rem', sm: '0.95rem' }, color: '#0f2027',
                  lineHeight: 1.85, fontWeight: 400,
                }}>
                  {selectedStudent.bio}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
                  <Box sx={{ height: '1px', width: 24, bgcolor: '#9a6b00' }} />
                  <Typography sx={{
                    fontSize: '0.78rem', fontWeight: 700, color: '#9a6b00',
                    letterSpacing: '0.04em',
                  }}>
                    {selectedStudent.name}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        )}
      </Dialog>
    </Section>
  )
}
