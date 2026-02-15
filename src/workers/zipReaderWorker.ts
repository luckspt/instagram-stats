import { ZipReader, BlobReader, TextWriter } from '@zip.js/zip.js'

// Worker listens for a File posted from main thread and streams message JSON entries back.
self.addEventListener('message', async (ev: MessageEvent) => {
  const file: File = ev.data?.file
  if (!file) {
    // eslint-disable-next-line no-console
    console.error('No file provided to worker')
    self.postMessage({ type: 'error', message: 'No file provided' })
    return
  }

  try {
    const reader = new ZipReader(new BlobReader(file))
    const entries = await reader.getEntries()

    for (const entry of entries) {
      try {
        if (entry.directory) continue

        const fname = entry.filename || ''
        const lower = fname.toLowerCase()

        // Only process JSON files under any "messages" folder (skip media folders)
        if (!lower.includes('/messages/') || !lower.endsWith('.json')) continue

        // derive a chat key from the path between '/messages/' and the filename
        // e.g. messages/inbox/thread_12345/message_1.json -> inbox/thread_12345
        const idx = lower.indexOf('/messages/')
        let chatKey = 'unknown'
        if (idx !== -1) {
          const after = fname.slice(idx + '/messages/'.length)
          const parts = after.split('/')
          if (parts.length >= 2) {
            // take all but the last segment (the file name)
            chatKey = parts.slice(0, parts.length - 1).join('/')
          } else if (parts.length === 1) {
            chatKey = parts[0]
          }
        }

        // Stream the entry as text. TextWriter returns the full text for that entry.
        const text = await entry.getData(new TextWriter(), { onprogress: (p) => {
          self.postMessage({ type: 'entry-progress', filename: fname, chatKey, loaded: p.loaded, total: p.total })
        }})

        // Send the text back to main thread for parsing, include chat key
        self.postMessage({ type: 'entry', filename: fname, chatKey, text })
      } catch (e: any) {
        self.postMessage({ type: 'entry-error', filename: entry.filename, message: e?.message || String(e) })
      }
    }

    await reader.close()
    self.postMessage({ type: 'done' })
  } catch (err: any) {
    self.postMessage({ type: 'error', message: err?.message || String(err) })
  }
})

export {}
