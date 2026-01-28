import { Card, CardContent, Typography } from '@mui/material';

export default function StatCard({ label, value, color = 'primary' }) {
  return (
    <Card elevation={3} sx={{ borderLeft: (t) => `6px solid ${t.palette[color].main}` }}>
      <CardContent>
        <Typography variant="overline" sx={{ opacity: 0.8 }}>{label}</Typography>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>{value}</Typography>
      </CardContent>
    </Card>
  );
}
