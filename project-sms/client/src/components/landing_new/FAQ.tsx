import { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import Section, { SectionHeading } from './Section'
import { LINE } from './site'

export default function FAQ({ data }: { data?: { q: string; a: string; id?: string }[] }) {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <Section id="faq">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' }, columnGap: 8, alignItems: 'start' }}>
        <SectionHeading title="Common questions" text="If yours is not here, call or write to us." />
        <Box sx={{ borderBottom: `1px solid ${LINE}` }}>
          {(data ?? []).map((item, i) => (
            <Accordion
              key={item.id || i}
              expanded={open === i}
              onChange={(_, expanded) => setOpen(expanded ? i : null)}
              elevation={0} disableGutters square
              sx={{ bgcolor: 'transparent', borderTop: `1px solid ${LINE}`, '&::before': { display: 'none' } }}
            >
              <AccordionSummary
                expandIcon={<AddIcon sx={{ color: 'text.primary' }} />}
                sx={{ px: 0, py: 1.25, '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': { transform: 'rotate(45deg)' } }}
              >
                <Typography component="h3" sx={{ fontWeight: 600, fontSize: { xs: '1.15rem', md: '1.25rem' }, pr: 2 }}>{item.q}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 0, pt: 0, pb: 3 }}>
                <Typography sx={{ color: 'text.secondary', fontSize: '1.1rem', lineHeight: 1.6, maxWidth: 620 }}>{item.a}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </Box>
    </Section>
  )
}
