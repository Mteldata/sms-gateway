import { Providers } from '@/components/gateway/providers'
import { GatewayApp } from '@/components/gateway/gateway-app'

export default function Home() {
  return (
    <Providers>
      <GatewayApp />
    </Providers>
  )
}
