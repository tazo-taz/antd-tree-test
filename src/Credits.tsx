import { Card, Typography } from 'antd'

const { Title, Paragraph } = Typography

export default function Credits() {
  return (
    <Card>
      <Title level={3} style={{ marginTop: 0 }}>
        Credits
      </Title>
      <Paragraph>Built with React 19 and TypeScript, bundled with Vite.</Paragraph>
      <Paragraph style={{ marginBottom: 0 }}>UI components, including the Tree, come from Ant Design 6.</Paragraph>
    </Card>
  )
}
