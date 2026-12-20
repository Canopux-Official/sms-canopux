import { Box, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import Section, { SectionHeading } from './Section'
import { LINE } from './site'

interface Course {
  courseId?: string
  id?: string
  title: string
  description: string
  level: string
  students: number
  duration: string
  features: string[]
  gradient: string
}

export default function Courses({ data }: { data?: Course[] }) {
  return (
    <Section id="courses">
      <SectionHeading title="Courses" text="See what we teach and find the course that fits you." />

      <Box sx={{ borderBottom: `1px solid ${LINE}` }}>
        {(data ?? []).map((course, i) => (
          <Box
            key={course.courseId || course.id || i}
            component="article"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '4fr 5fr 3fr' },
              columnGap: 5, rowGap: 2,
              py: { xs: 3.5, md: 4.5 },
              borderTop: `1px solid ${LINE}`,
            }}
          >
            <Box>
              <Typography variant="h3" sx={{ fontSize: { xs: '1.6rem', md: '1.9rem' }, lineHeight: 1.15, overflowWrap: 'anywhere' }}>
                {course.title}
              </Typography>
              {course.level && (
                <Box component="span" sx={{
                  display: 'inline-block', mt: 1.5, px: 1.5, py: 0.5, borderRadius: '8px',
                  background: course.gradient || '#e6eeeb', fontWeight: 600, fontSize: '0.95rem',
                }}>
                  {course.level}
                </Box>
              )}
            </Box>

            <Box>
              <Typography sx={{ fontSize: '1.1rem', lineHeight: 1.6 }}>{course.description}</Typography>
              {course.features?.length > 0 && (
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 0.75 }}>
                  {course.features.map((feature, j) => (
                    <Box component="li" key={j} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start', color: 'text.secondary' }}>
                      <CheckIcon sx={{ fontSize: 20, mt: '2px', color: 'success.main' }} />
                      <Typography component="span">{feature}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'row', md: 'column' }, gap: { xs: 4, md: 2 }, alignItems: { md: 'flex-end' }, textAlign: { md: 'right' } }}>
              {course.duration && <Fact value={course.duration} label="Duration" />}
              {course.students > 0 && <Fact value={course.students.toLocaleString('en-IN')} label="Students" />}
            </Box>
          </Box>
        ))}
      </Box>
    </Section>
  )
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: '1.3rem', lineHeight: 1.2 }}>{value}</Typography>
      <Typography sx={{ color: 'text.secondary' }}>{label}</Typography>
    </Box>
  )
}
