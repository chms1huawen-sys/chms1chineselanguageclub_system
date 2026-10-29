import { readFile, writeFile } from 'node:fs/promises'

const source = new URL('../public/logo-192.png', import.meta.url)
const target = new URL('../public/favicon.ico', import.meta.url)
const png = await readFile(source)

// Modern ICO files can embed PNG data. Keeping the source logo avoids a second
// design asset that could drift away from the public site's visual identity.
const header = Buffer.alloc(22)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header[6] = 192
header[7] = 192
header[8] = 0
header[9] = 0
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(png.length, 14)
header.writeUInt32LE(22, 18)

await writeFile(target, Buffer.concat([header, png]))
