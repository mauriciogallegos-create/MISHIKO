let transcriberPromise: Promise<any> | null = null;

export function pickBestAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export async function requestMicrophoneStream(): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('MIC_UNSUPPORTED');
  }
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
}

export async function getWhisperTranscriber(onProgress?: (pct: number) => void) {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const { pipeline, env } = await import('@huggingface/transformers');
      env.allowLocalModels = false;
      if (env.backends?.onnx?.wasm) {
        env.backends.onnx.wasm.numThreads = 1;
      }
      return pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
        dtype: 'q8',
        progress_callback: (p: any) => {
          if (p?.status === 'progress' && typeof p.progress === 'number' && onProgress) {
            onProgress(Math.round(p.progress));
          }
        },
      });
    })().catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }
  return transcriberPromise;
}

export async function blobToFloat32Audio16k(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    if (decoded.sampleRate === 16000 && decoded.numberOfChannels === 1) {
      return decoded.getChannelData(0);
    }
    const targetLength = Math.max(1, Math.ceil(decoded.duration * 16000));
    const offlineCtx = new OfflineAudioContext(1, targetLength, 16000);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);
    const resampled = await offlineCtx.startRendering();
    return resampled.getChannelData(0);
  } finally {
    try {
      await audioCtx.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function transcribeAudioBlob(
  blob: Blob,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const [audioData, transcriber] = await Promise.all([
    blobToFloat32Audio16k(blob),
    getWhisperTranscriber(onProgress),
  ]);
  const result = await transcriber(audioData, {
    language: 'spanish',
    task: 'transcribe',
  });
  return (result?.text || '').trim();
}
