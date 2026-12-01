import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const rawFiles = [
      ...formData.getAll('files'),
      ...formData.getAll('file'),
    ].filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (rawFiles.length === 0) {
      return NextResponse.json({ error: 'Please select at least one image file.' }, { status: 400 });
    }

    if (rawFiles.length > 10) {
      return NextResponse.json({ error: 'Upload up to 10 images at a time.' }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), 'uploads');
    await mkdir(uploadDir, { recursive: true });

    const urls: string[] = [];

    for (const file of rawFiles) {
      const ext = MIME_TO_EXT[file.type.toLowerCase()];
      if (!ext) {
        return NextResponse.json(
          { error: `Unsupported file type for "${file.name}". Please upload JPG, PNG, WEBP, GIF, or AVIF images.` },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `"${file.name}" exceeds the 5 MB limit.` },
          { status: 400 }
        );
      }

      const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, filename), buffer);
      urls.push(`/api/uploads/${filename}`);
    }

    return NextResponse.json({
      success: true,
      url: urls[0],
      urls,
    });
  } catch (error) {
    console.error('Admin upload error:', error);
    return NextResponse.json({ error: 'Failed to upload image file(s).' }, { status: 500 });
  }
}
