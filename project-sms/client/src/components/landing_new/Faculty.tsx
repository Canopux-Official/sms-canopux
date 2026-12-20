import { useState } from 'react'
import { Box, ButtonBase, Dialog, Divider, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import SchoolIcon from '@mui/icons-material/School'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import WorkHistoryOutlinedIcon from '@mui/icons-material/WorkHistoryOutlined'
import { NO_IMAGE } from '../../utils/noImage'
import Section, { SectionHeading } from './Section'
import { INK } from './site'

interface FacultyMember {
  id: string; name: string; title: string; subject: string
  experience: string; qualification: string; specialty: string
  initials: string; image: string; bio: string
}

/** Institutes type "10", "10+" or "10 years"; all of them read "10 years of experience". */
function experienceText(value: string) {
  const text = (value ?? '').trim()
  if (/experience/i.test(text)) return text
  return /^\d+\+?$/.test(text) ? `${text} years of experience` : `${text} of experience`
}

function FacultyCard({ member, onClick }: { member: FacultyMember; onClick: () => void }) {
  return (
    <ButtonBase onClick={onClick} sx={{
      display: 'block', width: '100%', textAlign: 'left', borderRadius: '20px',
      '&:hover img': { transform: 'scale(1.04)' }, '&.Mui-focusVisible': { outline: `3px solid ${INK}`, outlineOffset: 3 },
    }}>
      <Box sx={{ aspectRatio: '1', borderRadius: '20px', overflow: 'hidden', bgcolor: '#e6eeeb' }}>
        <Box
          component="img" src={member.image} alt="" loading="lazy"
          onError={(e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.src = NO_IMAGE }}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block', transition: 'transform 300ms ease' }}
        />
      </Box>
      <Typography sx={{ mt: 1.75, fontWeight: 700, fontSize: { xs: '1.1rem', sm: '1.25rem' }, lineHeight: 1.25 }}>{member.name}</Typography>
      <Typography sx={{ mt: 0.25, fontWeight: 500 }}>{member.subject}</Typography>
      {member.experience && <Typography sx={{ color: 'text.secondary' }}>{experienceText(member.experience)}</Typography>}
    </ButtonBase>
  )
}

export default function Faculty({ data, stats }: { data?: (Omit<FacultyMember, 'id'> & { id?: string })[]; stats?: { value: string; label: string }[] }) {
  const [selected, setSelected] = useState<FacultyMember | null>(null)
  const members: FacultyMember[] = (data ?? []).map((f, index) => ({ ...f, id: f.id || `f-${index}` }))

  return (
    <Section id="faculty" tone="white">
      <SectionHeading title="Our faculty" text="The teachers who guide our students every day." />
      {Boolean(stats?.length) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 7, rowGap: 2, mb: 6 }}>
          {stats?.map((s) => (
            <Box key={s.label}>
              <Typography sx={{ fontWeight: 700, fontStretch: '112%', fontSize: '2.25rem', lineHeight: 1 }}>{s.value}</Typography>
              <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>{s.label}</Typography>
            </Box>
          ))}
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, columnGap: { xs: 2, sm: 3 }, rowGap: 4 }}>
        {members.map((member) => (
          <FacultyCard key={member.id} member={member} onClick={() => setSelected(member)} />
        ))}
      </Box>

      <Dialog
        open={!!selected} onClose={() => setSelected(null)}
        maxWidth="md" fullWidth
        PaperProps={{
          sx: {
            borderRadius: { xs: '16px', sm: '24px' },
            overflow: 'hidden',
            boxShadow: '0 32px 80px rgba(0,0,0,0.18)',
            margin: { xs: '16px', sm: '32px' },  // breathing room on mobile
            maxHeight: { xs: 'calc(100vh - 32px)', sm: 'calc(100vh - 64px)' }, // limit height
          }
        }}
      >
        {selected && (
          <Box sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            height: { sm: '100%' },
            overflow: { xs: 'auto', sm: 'hidden' }, // mobile scrollable
          }}>

            {/* TOP on mobile / LEFT on desktop — Image */}
            <Box sx={{
              width: { xs: '100%', sm: 280 },
              height: { xs: 260, sm: 'auto' },   // fixed height on mobile
              flexShrink: 0,
              position: 'relative',
              overflow: 'hidden',
            }}>
              <Box
                component="img"
                src={selected.image}
                alt={selected.name}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center top',
                  display: 'block',
                }}
              />
              {/* Close button over image — visible on both */}
              <IconButton
                onClick={() => setSelected(null)}
                size="small"
                sx={{
                  position: 'absolute', top: 12, right: 12,
                  bgcolor: 'rgba(255,255,255,0.92)', color: '#0f2027',
                  '&:hover': { bgcolor: '#fff' },
                  borderRadius: '10px', p: 0.7,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>

            {/* BOTTOM on mobile / RIGHT on desktop — Details */}
            <Box sx={{
              flex: 1,
              px: { xs: 2.5, sm: 3 },
              py: { xs: 2.5, sm: 3 },
              display: 'flex',
              flexDirection: 'column',
              overflowY: { xs: 'visible', sm: 'auto' }, // desktop scrollable if content tall
            }}>
              <Typography sx={{
                fontWeight: 700,
                fontSize: { xs: '1rem', sm: '1.15rem' },
                color: '#0f2027', letterSpacing: '-0.01em'
              }}>
                {selected.name}
              </Typography>
              <Typography sx={{
                fontSize: 12.5, color: '#546e7a',
                mb: 2
              }}>
                {selected.title}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5, gap: 1, flexWrap: 'wrap' }}>
                <Box sx={{
                  bgcolor: '#e6eeeb', color: '#0f2027',
                  border: '1px solid #cfdcd7',
                  borderRadius: '8px', px: 1.8, py: 0.4,
                  fontSize: 12, fontWeight: 600,
                }}>
                  {selected.subject}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  <WorkHistoryOutlinedIcon sx={{ fontSize: 14, color: '#546e7a' }} />
                  <Typography sx={{ fontSize: 13, color: '#0f2027', fontWeight: 600, }}>
                    {experienceText(selected.experience)}
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ mb: 2.5, borderColor: 'rgba(15,32,39,0.07)' }} />

              <Typography sx={{
                fontWeight: 700,
                fontSize: '0.75rem', color: '#546e7a', mb: 1,
                textTransform: 'uppercase', letterSpacing: '0.08em'
              }}>
                About
              </Typography>
              <Typography sx={{
                fontSize: 15, color: '#0f2027', lineHeight: 1.75, mb: 3,
                
              }}>
                {selected.bio}
              </Typography>

              <Divider sx={{ mb: 2.5, borderColor: 'rgba(15,32,39,0.07)' }} />

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pb: { xs: 1, sm: 0 } }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, bgcolor: '#e6eeeb', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <SchoolIcon sx={{ fontSize: 15, color: '#0f2027' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 13, color: '#546e7a', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.2, }}>
                      Qualification
                    </Typography>
                    <Typography sx={{ fontSize: 15, color: '#0f2027', fontWeight: 600, }}>
                      {selected.qualification}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, bgcolor: '#e6eeeb', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AutoStoriesIcon sx={{ fontSize: 15, color: '#0f2027' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 13, color: '#546e7a', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.2, }}>
                      Specialty
                    </Typography>
                    <Typography sx={{ fontSize: 15, color: '#0f2027', fontWeight: 600, }}>
                      {selected.specialty}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>

          </Box>
        )}
      </Dialog>
    </Section>
  )
}
