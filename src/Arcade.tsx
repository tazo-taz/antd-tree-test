import type { ReactNode } from 'react'
import { Card, ConfigProvider, Typography, theme } from 'antd'

import { ARCADE_FONT, NEON } from './arcadeTheme'

const { Title } = Typography

export function ArcadeTitle({ children }: { children: ReactNode }) {
  return (
    <Title
      level={1}
      style={{
        margin: 0,
        fontFamily: ARCADE_FONT,
        fontWeight: 900,
        letterSpacing: 8,
        textTransform: 'uppercase',
        textAlign: 'center',
        background: `linear-gradient(90deg, ${NEON.pink}, ${NEON.yellow}, ${NEON.cyan}, ${NEON.blue})`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        filter: 'drop-shadow(0 0 10px rgba(60, 240, 192, 0.45))',
      }}
    >
      {children}
    </Title>
  )
}

export function ArcadeCard({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: { colorPrimary: '#13c2c2', fontFamily: ARCADE_FONT },
      }}
    >
      <Card
        variant="borderless"
        style={{
          background: 'radial-gradient(circle at 50% 0%, #2a1a5e 0%, #120a2e 55%, #07041a 100%)',
          boxShadow: '0 0 0 2px #3b2a7a, 0 12px 40px rgba(20, 0, 60, 0.5)',
          borderRadius: 20,
        }}
        styles={{ body: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 } }}
      >
        {children}
      </Card>
    </ConfigProvider>
  )
}
