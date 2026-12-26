import assert from 'node:assert/strict'
import test from 'node:test'
import { createWsTransport } from '../src/api.js'

test('重连后丢弃旧连接的事件和延迟解码的消息', async () => {
  const sockets = []
  const events = []
  class Socket {
    constructor() { sockets.push(this) }
    on(event, handler) { this[event] = handler }
  }
  const transport = createWsTransport({
    url: 'ws://example.test', WebSocketImpl: Socket, sleep: async () => {},
    onEvent: (event) => events.push(event),
  })
  transport.start()
  transport.start()
  assert.equal(sockets.length, 1)
  const old = sockets[0]
  old.open()
  const frame = JSON.stringify({ post_type: 'message' })
  old.message({ text: async () => frame })
  old.close()
  await new Promise((resolve) => setImmediate(resolve))
  const current = sockets[1]
  current.open()
  old.close()
  old.message(frame)
  current.message(frame)
  assert.equal(transport.state().connected, true)
  assert.equal(events.length, 1)
  transport.close()
  current.open()
  assert.equal(transport.state().connected, false)
})
