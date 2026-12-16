export declare const FRAMES: Array<'shell' | 'canvas'>
export declare const FRAME_DESCRIPTIONS: Record<'shell' | 'canvas', string>
export declare function frameOf(text: string): 'shell' | 'canvas' | null
export declare function applyFrame(currentText: string, frameText: string): string
export declare function describeFrame(mocksText: string, frame: 'shell' | 'canvas'): string
