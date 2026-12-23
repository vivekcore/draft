import { createDrawing, deleteShape, getAllDrawings, updateShape } from '@/db/drawing-storage';
import { getContrastTextColor, getUserColor } from '@/utils/colors';
import { DEFAULT_FONT_FAMILY } from '@/utils/fonts';
import { Shapes, TEdgeType, TStrokeStyle } from './types';
import { Tshape } from './types';

export type ShapeOwnerInfo = {
  userId: string;
  displayName: string;
};

export type LocalGameOptions = {
  owner?: ShapeOwnerInfo;
  fontFamily?: { current: string };
};

type TextEditingState = {
  text: string;
  x: number;
  y: number;
  color: string;
  fontFamily: string;
  fontSize: number;
  caretVisible: boolean;
};

export type LocalDrawSync = {
  initialShapes: Shapes[];
  onCreate: (shape: Shapes) => void;
  onUpdate: (shape: Shapes) => void;
  onDelete: (shapeId: string) => void;
  onDeleteAll?: () => void;
};

const ERASER_CURSOR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.5" fill="none" stroke="white" stroke-width="1.5"/></svg>';
const ERASER_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(ERASER_CURSOR_SVG)}") 9 9, crosshair`;

export class LocalGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private existingShapes: Shapes[];
  private history: Shapes[];
  private shapeCount: number;
  private maxHistory: number;
  private strokeColor: { current: string };
  private strokeWidth: { current: number };
  private strokeStyle: { current: TStrokeStyle };
  private edgeType: { current: TEdgeType };
  private shapeKind: { current: Tshape };
  private clicked: boolean;
  private startX: number;
  private startY: number;
  private destroyed: boolean;
  private selectedShape: Shapes | null;
  private isDragging: boolean;
  private lastX: number;
  private lastY: number;
  private resizeHandle = -1; // -1 = moving, 0+ = resizing
  private original: Shapes | null = null; // copy of the shape before dragging
  private eraseUndoStack: Shapes[][];
  private eraseRedoStack: Shapes[][];
  private erasedThisGesture: Shapes[];
  private lastEraseX: number;
  private lastEraseY: number;
  private pendingWrites: Promise<unknown>[];
  private editingText: TextEditingState | null = null;
  private textInput: HTMLTextAreaElement | null = null;
  private caretTimer: number | null = null;
  constructor(
    canvas: HTMLCanvasElement,
    strokeColor: { current: string },
    strokeWidth: { current: number },
    strokeStyle: { current: TStrokeStyle },
    edgeType: { current: TEdgeType },
    shapeKind: { current: Tshape },
    private onShapeCreated: () => void = () => {},
    private projectId: string = 'default-project',
    private sync?: LocalDrawSync,
    private options?: LocalGameOptions,
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.existingShapes = [];
    this.history = [];
    this.shapeCount = 0;
    this.maxHistory = 50;
    this.strokeColor = strokeColor;
    this.strokeWidth = strokeWidth;
    this.strokeStyle = strokeStyle;
    this.edgeType = edgeType;
    this.shapeKind = shapeKind;
    this.clicked = false;
    this.startX = 0;
    this.startY = 0;
    this.selectedShape = null;
    this.destroyed = false;
    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.eraseUndoStack = [];
    this.eraseRedoStack = [];
    this.erasedThisGesture = [];
    this.lastEraseX = 0;
    this.lastEraseY = 0;
    this.pendingWrites = [];
    this.init();
    this.initMouseEvents();
    this.updateToolCursor();
  }

  // Called by the React toolbar when the active tool changes.
  updateToolCursor() {
    if (this.shapeKind.current === 'eraser') {
      this.canvas.style.cursor = ERASER_CURSOR;
    } else if (this.shapeKind.current === 'text') {
      this.canvas.style.cursor = 'text';
    } else if (this.shapeKind.current !== null) {
      this.canvas.style.cursor = 'crosshair';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  private updateCursorAt(x: number, y: number) {
    if (this.shapeKind.current === 'eraser') {
      this.canvas.style.cursor = ERASER_CURSOR;
      return;
    }
    if (this.shapeKind.current === 'text') {
      this.canvas.style.cursor = 'text';
      return;
    }
    if (this.shapeKind.current !== null) {
      this.canvas.style.cursor = 'crosshair';
      return;
    }

    const overHandle = !!this.selectedShape && this.getHandles(this.selectedShape).some(
      (handle) => Math.abs(handle.x - x) <= 8 && Math.abs(handle.y - y) <= 8,
    );
    this.canvas.style.cursor = overHandle || !!this.pickShape(x, y) ? 'pointer' : 'default';
  }

  changeShape(){
    this.shapeKind.current = null;
    return this.shapeKind.current;
  }

  async init() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (!this.ctx) return;

    this.existingShapes = this.sync
      ? [...this.sync.initialShapes]
      : await this.getShapes();
    this.shapeCount = this.existingShapes.length;
    if (this.destroyed) return;

    this.ctx.fillStyle = '#171613';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ClearCanvas();
  }

  ClearCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.existingShapes.forEach((shape) => {
      this.drawShapes(shape);
      this.drawOwnerLabel(shape);
    });
    if (this.selectedShape) this.drawSelection(this.selectedShape);
    this.drawEditingText();
  }

  private getFontFamily() {
    return this.options?.fontFamily?.current || DEFAULT_FONT_FAMILY;
  }

  private ownerMeta() {
    const owner = this.options?.owner;
    if (!owner) return {};
    return {
      createdBy: owner.userId,
      createdByName: owner.displayName,
      createdByColor: getUserColor(owner.userId),
    };
  }

  private drawOwnerLabel(shape: Shapes) {
    const name = shape.createdByName?.trim();
    if (!name) return;

    const label = name.length > 18 ? `${name.slice(0, 17)}…` : name;
    const color =
      shape.createdByColor ||
      getUserColor(shape.createdBy || shape.createdByName || '');
    const left = Math.min(shape.startX, shape.endX);
    const top = Math.min(shape.startY, shape.endY);

    this.ctx.save();
    this.ctx.font = '600 10px ui-sans-serif, system-ui, Arial, sans-serif';
    const paddingX = 6;
    const height = 16;
    const width = this.ctx.measureText(label).width + paddingX * 2;
    const labelX = Math.max(
      4,
      Math.min(left, this.canvas.width - width - 4),
    );
    let labelY = top - height - 4;
    if (labelY < 4) labelY = top + 4;
    labelY = Math.min(labelY, this.canvas.height - height - 4);

    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(labelX, labelY, width, height, 5);
    this.ctx.fill();
    this.ctx.fillStyle = getContrastTextColor(color);
    this.ctx.textBaseline = 'middle';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(label, labelX + paddingX, labelY + height / 2 + 0.5);
    this.ctx.restore();
  }
  getStrokeType(type: TStrokeStyle = this.strokeStyle.current) {
    if (type === 'Solid') {
      this.ctx.setLineDash([]);
    } else if (type === 'Dashed') {
      this.ctx.setLineDash([10, 5]);
    } else if (type === 'Dotted') {
      this.ctx.setLineDash([1, 8]);
    }
  }
  drawShapes(shape: Shapes) {
    this.ctx.strokeStyle = shape.attributes.color;
    this.ctx.lineWidth = shape.attributes.width;
    this.getStrokeType(shape.attributes.style);
    this.ctx.beginPath();
    switch (shape.type) {
      case 'rectangle': {
        const w = shape.endX - shape.startX;
        const h = shape.endY - shape.startY;
        if (shape.attributes.edge === 'round') {
          this.ctx.roundRect(shape.startX, shape.startY, w, h, 20);
        } else {
          this.ctx.rect(shape.startX, shape.startY, w, h);
        }
        break;
      }
      case 'text': {
        const left = Math.min(shape.startX, shape.endX);
        const top = Math.min(shape.startY, shape.endY);
        const boxWidth = Math.max(1, Math.abs(shape.endX - shape.startX));
        const boxHeight = Math.max(1, Math.abs(shape.endY - shape.startY));
        const lineHeight = shape.fontSize * 1.3;
        const fontFamily = shape.fontFamily || DEFAULT_FONT_FAMILY;

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(left, top, boxWidth, boxHeight);
        this.ctx.clip();
        this.ctx.font = `${shape.fontSize}px ${fontFamily}`;
        this.ctx.textBaseline = 'top';
        this.ctx.fillStyle = shape.attributes.color;
        this.getWrappedTextLines(shape.text, shape.fontSize, boxWidth, fontFamily).forEach((line, index) => {
          this.ctx.fillText(line, left, top + index * lineHeight, boxWidth);
        });
        this.ctx.restore();
        return;
      }
      case 'ellipse':
        this.ctx.ellipse(
          (shape.startX + shape.endX) / 2,
          (shape.startY + shape.endY) / 2,
          Math.abs(shape.endX - shape.startX) / 2,
          Math.abs(shape.endY - shape.startY) / 2,
          0,
          0,
          2 * Math.PI,
        );
        break;
      case 'line':
        this.ctx.strokeStyle = shape.attributes.color;
        this.ctx.lineWidth = shape.attributes.width;
        this.getStrokeType(shape.attributes.style);
        this.ctx.moveTo(shape.startX, shape.startY);
        this.ctx.lineTo(shape.endX, shape.endY);
        break;
      case 'triangle':
        this.ctx.strokeStyle = shape.attributes.color;
        this.ctx.lineWidth = shape.attributes.width;
        this.getStrokeType(shape.attributes.style);
        if (shape.attributes.edge === 'round') {
          const x1 = (shape.startX + shape.endX) / 2;
          const y1 = shape.startY;
          const x2 = shape.endX;
          const y2 = shape.endY;
          const x3 = shape.startX;
          const y3 = shape.endY;

          const radius = 12;

          this.ctx.moveTo((x1 + x3) / 2, (y1 + y3) / 2);

          this.ctx.arcTo(x1, y1, x2, y2, radius);
          this.ctx.arcTo(x2, y2, x3, y3, radius);
          this.ctx.arcTo(x3, y3, x1, y1, radius);
        } else {
          this.ctx.moveTo((shape.startX + shape.endX) / 2, shape.startY);
          this.ctx.lineTo(shape.startX, shape.endY);
          this.ctx.lineTo(shape.endX, shape.endY);
        }

        this.ctx.closePath();
        break;
      case 'diamond':
        this.ctx.strokeStyle = shape.attributes.color;
        this.ctx.lineWidth = shape.attributes.width;
        this.getStrokeType(shape.attributes.style);

        const midX = (shape.startX + shape.endX) / 2;
        const midY = (shape.startY + shape.endY) / 2;

        const top = { x: midX, y: shape.startY };
        const right = { x: shape.endX, y: midY };
        const bottom = { x: midX, y: shape.endY };
        const left = { x: shape.startX, y: midY };

        if (shape.attributes.edge === 'round') {
          const w = Math.abs(shape.endX - shape.startX);
          const h = Math.abs(shape.endY - shape.startY);
          const radius = Math.min(12, w / 4, h / 4);

          this.ctx.moveTo((left.x + top.x) / 2, (left.y + top.y) / 2);
          this.ctx.arcTo(top.x, top.y, right.x, right.y, radius);
          this.ctx.arcTo(right.x, right.y, bottom.x, bottom.y, radius);
          this.ctx.arcTo(bottom.x, bottom.y, left.x, left.y, radius);
          this.ctx.arcTo(left.x, left.y, top.x, top.y, radius);
        } else {
          this.ctx.moveTo(top.x, top.y);
          this.ctx.lineTo(right.x, right.y);
          this.ctx.lineTo(bottom.x, bottom.y);
          this.ctx.lineTo(left.x, left.y);
        }
        this.ctx.closePath();
        break;
      case 'arrow':
        this.ctx.strokeStyle = shape.attributes.color;
        this.ctx.lineWidth = shape.attributes.width;
        this.getStrokeType(shape.attributes.style);

        const { startX, startY, endX, endY } = shape;

        if (shape.attributes.edge === 'round') {
          this.ctx.lineCap = 'round';
          this.ctx.lineJoin = 'round';
        } else {
          this.ctx.lineCap = 'butt';
          this.ctx.lineJoin = 'miter';
        }

        const angle = Math.atan2(endY - startY, endX - startX);
        const length = Math.hypot(endX - startX, endY - startY);

        // head size, but never bigger than the arrow itself while dragging
        const headLength = Math.min(16, length / 2);
        const headAngle = Math.PI / 6; // 30 degrees

        // the line
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(endX, endY);

        // the head (two lines going back from the tip)
        this.ctx.moveTo(endX, endY);
        this.ctx.lineTo(
          endX - headLength * Math.cos(angle - headAngle),
          endY - headLength * Math.sin(angle - headAngle),
        );
        this.ctx.moveTo(endX, endY);
        this.ctx.lineTo(
          endX - headLength * Math.cos(angle + headAngle),
          endY - headLength * Math.sin(angle + headAngle),
        );

        break;

      default:
        break;
    }
    this.ctx.stroke();
  }
  private getWrappedTextLines(
    text: string,
    fontSize: number,
    maxWidth: number,
    fontFamily: string = DEFAULT_FONT_FAMILY,
  ): string[] {
    this.ctx.save();
    this.ctx.font = `${fontSize}px ${fontFamily}`;
    const lines: string[] = [];

    for (const paragraph of text.split('\n')) {
      if (!paragraph) {
        lines.push('');
        continue;
      }

      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && this.ctx.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }

    this.ctx.restore();
    return lines.length ? lines : [''];
  }

  addText(
    text: string,
    x: number,
    y: number,
    options?: { fontFamily?: string; color?: string; fontSize?: number },
  ) {
    const value = text.replace(/\s+$/, '');
    if (!value.trim()) return;

    const fontSize = options?.fontSize ?? 24;
    const fontFamily = options?.fontFamily || this.getFontFamily();
    const color = options?.color || this.strokeColor.current;
    const maxWidth = 360;
    const lines = this.getWrappedTextLines(value, fontSize, maxWidth, fontFamily);
    this.ctx.save();
    this.ctx.font = `${fontSize}px ${fontFamily}`;
    const measuredWidth = Math.max(...lines.map((line) => this.ctx.measureText(line).width), fontSize);
    this.ctx.restore();

    const lineHeight = fontSize * 1.3;
    const width = Math.min(maxWidth, Math.ceil(measuredWidth));
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'text',
      text: value,
      fontSize,
      fontFamily,
      startX: x,
      startY: y,
      endX: x + width,
      endY: y + lines.length * lineHeight,
      attributes: {
        style: 'Solid',
        color,
        width: 1,
        edge: 'square',
      },
    };

    this.existingShapes.push(shape);
    this.shapeCount = this.existingShapes.length;
    this.selectedShape = shape;
    this.shapeKind.current = null;
    this.persistCreate(shape);
    this.onShapeCreated();
    this.ClearCanvas();
  }

  private startCaretTimer() {
    this.stopCaretTimer();
    this.caretTimer = window.setInterval(() => {
      if (!this.editingText) return;
      this.editingText.caretVisible = !this.editingText.caretVisible;
      this.ClearCanvas();
    }, 530);
  }

  private stopCaretTimer() {
    if (this.caretTimer !== null) {
      window.clearInterval(this.caretTimer);
      this.caretTimer = null;
    }
  }

  private handleTextInput = () => {
    if (!this.editingText || !this.textInput) return;
    this.editingText.text = this.textInput.value;
    this.editingText.caretVisible = true;
    this.startCaretTimer();
    this.ClearCanvas();
  };

  private handleTextKeyDown = (event: KeyboardEvent) => {
    if (!this.editingText) return;
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancelTextEditing();
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.commitTextEditing();
    }
  };

  private handleTextBlur = () => {
    if (this.editingText) this.commitTextEditing();
  };

  private cleanupTextEditor() {
    this.stopCaretTimer();
    const input = this.textInput;
    this.textInput = null;
    if (!input) return;
    input.removeEventListener('input', this.handleTextInput);
    input.removeEventListener('keydown', this.handleTextKeyDown);
    input.removeEventListener('blur', this.handleTextBlur);
    input.remove();
  }

  private startTextEditing(x: number, y: number) {
    if (this.editingText) this.commitTextEditing();
    if (typeof document === 'undefined') return;

    this.selectedShape = null;
    this.clicked = false;
    this.editingText = {
      text: '',
      x,
      y,
      color: this.strokeColor.current,
      fontFamily: this.getFontFamily(),
      fontSize: 24,
      caretVisible: true,
    };

    const input = document.createElement('textarea');
    input.value = '';
    input.rows = 1;
    input.setAttribute('aria-label', 'Canvas text input');
    input.setAttribute('autocomplete', 'off');
    input.spellcheck = false;
    Object.assign(input.style, {
      position: 'fixed',
      left: `${Math.min(x, window.innerWidth - 8)}px`,
      top: `${Math.min(y, window.innerHeight - 8)}px`,
      width: '1px',
      height: '1px',
      opacity: '0',
      border: '0',
      padding: '0',
      margin: '0',
      resize: 'none',
      pointerEvents: 'none',
      zIndex: '-1',
    });
    this.textInput = input;
    input.addEventListener('input', this.handleTextInput);
    input.addEventListener('keydown', this.handleTextKeyDown);
    input.addEventListener('blur', this.handleTextBlur);
    document.body.appendChild(input);
    input.focus({ preventScroll: true });
    this.startCaretTimer();
    this.ClearCanvas();
  }

  private commitTextEditing() {
    const edit = this.editingText;
    if (!edit) return;
    this.editingText = null;
    this.cleanupTextEditor();

    if (edit.text.trim()) {
      this.addText(edit.text, edit.x, edit.y, {
        color: edit.color,
        fontFamily: edit.fontFamily,
        fontSize: edit.fontSize,
      });
    } else {
      this.ClearCanvas();
    }
  }

  private cancelTextEditing() {
    if (!this.editingText) return;
    this.editingText = null;
    this.cleanupTextEditor();
    this.ClearCanvas();
  }

  private drawEditingText() {
    const edit = this.editingText;
    if (!edit) return;

    const maxWidth = 360;
    const lineHeight = edit.fontSize * 1.3;
    const lines = this.getWrappedTextLines(
      edit.text,
      edit.fontSize,
      maxWidth,
      edit.fontFamily,
    );

    this.ctx.save();
    this.ctx.font = `${edit.fontSize}px ${edit.fontFamily}`;
    this.ctx.textBaseline = 'top';
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = edit.color;
    lines.forEach((line, index) => {
      this.ctx.fillText(line, edit.x, edit.y + index * lineHeight);
    });

    if (edit.caretVisible) {
      const lastLine = lines[lines.length - 1] || '';
      const caretX = edit.x + this.ctx.measureText(lastLine).width;
      const caretY = edit.y + (lines.length - 1) * lineHeight;
      this.ctx.fillRect(
        caretX + 1,
        caretY + 2,
        Math.max(1.5, edit.fontSize / 14),
        edit.fontSize * 1.05,
      );
    }
    this.ctx.restore();
  }

  private trackWrite(write: Promise<unknown>) {
    this.pendingWrites.push(write);
    void write.catch((error) => console.error('Could not persist drawing change', error));
  }

  async flushPendingWrites() {
    while (this.pendingWrites.length) {
      const writes = this.pendingWrites;
      this.pendingWrites = [];
      await Promise.all(writes);
    }
  }

  private persistCreate(shape: Shapes) {
    if (this.sync) this.sync.onCreate(shape);
    else this.trackWrite(createDrawing(shape, this.projectId));
  }

  private persistUpdate(shape: Shapes) {
    if (this.sync) this.sync.onUpdate(shape);
    else this.trackWrite(updateShape(shape, this.projectId));
  }

  private persistDelete(shapeId: string) {
    if (this.sync) this.sync.onDelete(shapeId);
    else this.trackWrite(deleteShape(shapeId, this.projectId));
  }

  applyRemoteCreate(shape: Shapes) {
    const index = this.existingShapes.findIndex((item) => item.id === shape.id);
    if (index >= 0) this.existingShapes[index] = shape;
    else this.existingShapes.push(shape);
    this.shapeCount = this.existingShapes.length;
    this.ClearCanvas();
  }

  applyRemoteUpdate(shape: Shapes) {
    const index = this.existingShapes.findIndex((item) => item.id === shape.id);
    if (index >= 0) this.existingShapes[index] = shape;
    else this.existingShapes.push(shape);
    if (this.selectedShape?.id === shape.id) this.selectedShape = shape;
    this.shapeCount = this.existingShapes.length;
    this.ClearCanvas();
  }

  applyRemoteDelete(shapeId: string) {
    this.existingShapes = this.existingShapes.filter((shape) => shape.id !== shapeId);
    if (this.selectedShape?.id === shapeId) this.selectedShape = null;
    this.shapeCount = this.existingShapes.length;
    this.ClearCanvas();
  }

  applyRemoteClear() {
    this.existingShapes = [];
    this.selectedShape = null;
    this.shapeCount = 0;
    this.ClearCanvas();
  }

  async getShapes() {
    try {
      const res = await getAllDrawings(this.projectId);
      // oldest first, so newer shapes stay on top
      const resposne = res.sort((a, b) => a.createdAt - b.createdAt).map((e) => e.elements);
      return resposne;
    } catch (error) {
      console.log(JSON.stringify(error));
      return [];
    }
  }
  initMouseEvents() {
    this.canvas.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
  }
  destroy() {
    this.canvas.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.editingText = null;
    this.cleanupTextEditor();
    this.destroyed = true;
  }

  private onMouseDown = (e: MouseEvent) => {
    const x = e.offsetX;
    const y = e.offsetY;
    if (this.editingText) {
      const wasEditingText = this.shapeKind.current === 'text';
      this.commitTextEditing();
      if (wasEditingText) {
        this.clicked = false;
        this.updateCursorAt(x, y);
        return;
      }
    }
    this.updateCursorAt(x, y);
    if (this.shapeKind.current === 'text') {
      e.preventDefault();
      this.clicked = false;
      this.startTextEditing(x, y);
      return;
    }
    this.clicked = true;
    this.startX = x;
    this.startY = y;

    if (this.shapeKind.current === 'eraser') {
      this.selectedShape = null;
      this.erasedThisGesture = [];
      this.lastEraseX = x;
      this.lastEraseY = y;
      this.eraseAt(x, y);
      this.ClearCanvas();
      this.updateCursorAt(x, y);
      return;
    }

    if (this.shapeKind.current === null) {
      // a handle on the selected shape wins, otherwise pick a shape
      this.resizeHandle = this.selectedShape
        ? this.getHandles(this.selectedShape).findIndex(
            (h) => Math.abs(h.x - x) <= 8 && Math.abs(h.y - y) <= 8,
          )
        : -1;
      if (this.resizeHandle === -1) this.selectedShape = this.pickShape(x, y);
      this.isDragging = !!this.selectedShape;
      this.original = this.selectedShape ? { ...this.selectedShape } : null;
    } else {
      this.selectedShape = null;
    }
    this.updateCursorAt(x, y);
    this.ClearCanvas();
  };
  private onMouseUp = (e: MouseEvent) => {
    this.clicked = false;
    if (this.shapeKind.current === 'text') return;
    if (this.shapeKind.current === 'eraser') {
      if (this.erasedThisGesture.length) {
        this.eraseUndoStack.push([...this.erasedThisGesture]);
        if (this.eraseUndoStack.length > this.maxHistory) this.eraseUndoStack.shift();
        this.eraseRedoStack = [];
      }
      this.erasedThisGesture = [];
      this.updateCursorAt(e.offsetX, e.offsetY);
      this.ClearCanvas();
      return;
    }
    if (this.shapeKind.current === null) {
      const moved = e.offsetX !== this.startX || e.offsetY !== this.startY;
      if (this.isDragging && this.selectedShape && moved) this.persistUpdate(this.selectedShape);
      this.isDragging = false;
      this.updateCursorAt(e.offsetX, e.offsetY);
      return;
    }
if (e.offsetX === this.startX && e.offsetY === this.startY) return;
const countBefore = this.existingShapes.length;
    const width = e.offsetX - this.startX;
    const height = e.offsetY - this.startY;

    switch (this.shapeKind.current) {
      case 'rectangle':
        this.BroadCastRectangle(width, height);
        break;
      case 'ellipse':
        this.BroadCastEllipse(width, height);
        break;
      case 'line':
        this.BroadCastLine(e.offsetX, e.offsetY);
        break;
      case 'triangle':
        this.BroadCastTriangle(e.offsetX, e.offsetY);
        break;
      case 'diamond':
        this.BroadCastDiamond(e.offsetX, e.offsetY);
        break;
      case 'arrow':
        this.BroadCastArrow(e.offsetX, e.offsetY);
        break;
      default:
        break;
    }
    if (this.existingShapes.length > countBefore) {
  this.selectedShape = this.existingShapes[this.existingShapes.length - 1];
  this.shapeKind.current = null; // switch to select right away
  this.onShapeCreated(); // update the toolbar
}
this.updateCursorAt(e.offsetX, e.offsetY);
this.ClearCanvas();
  };
  private onMouseMove = (e: MouseEvent) => {
    const x = e.offsetX;
    const y = e.offsetY;
    if (this.clicked === false) {
      this.updateCursorAt(x, y);
      return;
    }
    this.updateCursorAt(x, y);

    if (this.shapeKind.current === 'eraser') {
      const distance = Math.hypot(x - this.lastEraseX, y - this.lastEraseY);
      const spacing = 5;
      const steps = Math.max(1, Math.ceil(distance / spacing));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        this.eraseAt(
          this.lastEraseX + (x - this.lastEraseX) * t,
          this.lastEraseY + (y - this.lastEraseY) * t,
        );
      }
      this.lastEraseX = x;
      this.lastEraseY = y;
      this.ClearCanvas();
      return;
    }

    if (this.shapeKind.current === null) {
      if (this.isDragging) this.dragSelected(x, y);
      return;
    }
    const width = x - this.startX;
    const height = y - this.startY;
    this.ClearCanvas();
    this.getStrokeType();
    this.ctx.strokeStyle = this.strokeColor.current;
    this.ctx.lineWidth = this.strokeWidth.current;

    this.ctx.beginPath();
    switch (this.shapeKind.current) {
      case 'rectangle':
        if (this.edgeType.current === 'round') {
          this.ctx.roundRect(this.startX, this.startY, width, height, 20);
        } else {
          this.ctx.strokeRect(this.startX, this.startY, width, height);
        }

        break;
      case 'circle':
        this.CreateCircle(width, height);
        break;
      case 'ellipse':
        this.CreateEllipse(width, height);
        break;
      case 'line':
        this.CreateLine(x, y);
        break;
      case 'triangle':
        this.CreateTriangle(x, y);
        break;
      case 'diamond':
        this.CreateDiamond(x, y);
        break;
      case 'arrow':
        this.CreateArrow(x, y);
        break;
      default:
        break;
    }
    this.ctx.stroke();
  };
  // Remove any shape whose rendered outline intersects the eraser's circular brush.
  // Path-based hit testing avoids erasing empty areas inside ellipses and polygons.
  private eraseAt(x: number, y: number) {
    const radius = 9;
    const removed: Shapes[] = [];

    this.existingShapes = this.existingShapes.filter((shape) => {
      let hit = false;
      if (shape.type === 'text') {
        const left = Math.min(shape.startX, shape.endX);
        const right = Math.max(shape.startX, shape.endX);
        const top = Math.min(shape.startY, shape.endY);
        const bottom = Math.max(shape.startY, shape.endY);
        hit =
          x >= left - radius &&
          x <= right + radius &&
          y >= top - radius &&
          y <= bottom + radius;
      } else {
        const path = this.getShapePath(shape);
        this.ctx.save();
        this.ctx.setLineDash([]);
        this.ctx.lineWidth = shape.attributes.width + radius * 2;
        hit = this.ctx.isPointInStroke(path, x, y);
        this.ctx.restore();
      }
      if (hit) removed.push(shape);
      return !hit;
    });

    if (!removed.length) return;
    this.shapeCount = this.existingShapes.length;
    for (const shape of removed) {
      this.erasedThisGesture.push(shape);
      this.persistDelete(shape.id);
    }
    if (this.selectedShape && removed.some((shape) => shape.id === this.selectedShape?.id)) {
      this.selectedShape = null;
    }
  }

  private getShapePath(shape: Shapes): Path2D {
    const path = new Path2D();
    const { startX, startY, endX, endY } = shape;
    switch (shape.type) {
      case 'rectangle': {
        const width = endX - startX;
        const height = endY - startY;
        if (shape.attributes.edge === 'round') path.roundRect(startX, startY, width, height, 20);
        else path.rect(startX, startY, width, height);
        break;
      }
      case 'ellipse':
        path.ellipse(
          (startX + endX) / 2,
          (startY + endY) / 2,
          Math.abs(endX - startX) / 2,
          Math.abs(endY - startY) / 2,
          0,
          0,
          Math.PI * 2,
        );
        break;
      case 'line':
        path.moveTo(startX, startY);
        path.lineTo(endX, endY);
        break;
      case 'triangle': {
        const top = { x: (startX + endX) / 2, y: startY };
        const left = { x: startX, y: endY };
        const right = { x: endX, y: endY };
        if (shape.attributes.edge === 'round') {
          path.moveTo((top.x + left.x) / 2, (top.y + left.y) / 2);
          path.arcTo(top.x, top.y, right.x, right.y, 12);
          path.arcTo(right.x, right.y, left.x, left.y, 12);
          path.arcTo(left.x, left.y, top.x, top.y, 12);
        } else {
          path.moveTo(top.x, top.y);
          path.lineTo(left.x, left.y);
          path.lineTo(right.x, right.y);
        }
        path.closePath();
        break;
      }
      case 'diamond': {
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        const top = { x: midX, y: startY };
        const right = { x: endX, y: midY };
        const bottom = { x: midX, y: endY };
        const left = { x: startX, y: midY };
        if (shape.attributes.edge === 'round') {
          const radius = Math.min(12, Math.abs(endX - startX) / 4, Math.abs(endY - startY) / 4);
          path.moveTo((left.x + top.x) / 2, (left.y + top.y) / 2);
          path.arcTo(top.x, top.y, right.x, right.y, radius);
          path.arcTo(right.x, right.y, bottom.x, bottom.y, radius);
          path.arcTo(bottom.x, bottom.y, left.x, left.y, radius);
          path.arcTo(left.x, left.y, top.x, top.y, radius);
        } else {
          path.moveTo(top.x, top.y);
          path.lineTo(right.x, right.y);
          path.lineTo(bottom.x, bottom.y);
          path.lineTo(left.x, left.y);
        }
        path.closePath();
        break;
      }
      case 'arrow': {
        const angle = Math.atan2(endY - startY, endX - startX);
        const headLength = Math.min(16, Math.hypot(endX - startX, endY - startY) / 2);
        const headAngle = Math.PI / 6;
        path.moveTo(startX, startY);
        path.lineTo(endX, endY);
        path.moveTo(endX, endY);
        path.lineTo(endX - headLength * Math.cos(angle - headAngle), endY - headLength * Math.sin(angle - headAngle));
        path.moveTo(endX, endY);
        path.lineTo(endX - headLength * Math.cos(angle + headAngle), endY - headLength * Math.sin(angle + headAngle));
        break;
      }
      case 'pencil':
        path.moveTo(startX, startY);
        path.lineTo(endX, endY);
        break;
    }
    return path;
  }

  private getHandles(shape: Shapes) {
    const { startX, startY, endX, endY } = shape;
    if (shape.type === 'line' || shape.type === 'arrow') {
      return [
        { x: startX, y: startY },
        { x: endX, y: endY },
      ];
    }
    const left = Math.min(startX, endX);
    const right = Math.max(startX, endX);
    const top = Math.min(startY, endY);
    const bottom = Math.max(startY, endY);
    // order matters: the opposite corner of i is 3 - i
    return [
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom },
    ];
  }

  private dragSelected(x: number, y: number) {
    const shape = this.selectedShape;
    const from = this.original;
    if (!shape || !from) return;

    if (this.resizeHandle === -1) {
      const dx = x - this.startX;
      const dy = y - this.startY;
      shape.startX = from.startX + dx;
      shape.startY = from.startY + dy;
      shape.endX = from.endX + dx;
      shape.endY = from.endY + dy;
    } else if (shape.type === 'line' || shape.type === 'arrow') {
      if (this.resizeHandle === 0) {
        shape.startX = x;
        shape.startY = y;
      } else {
        shape.endX = x;
        shape.endY = y;
      }
    } else {
      // keep the opposite corner fixed
      const anchor = this.getHandles(from)[3 - this.resizeHandle];
      // keeps upside-down triangles upside down
      const flipX = from.startX > from.endX;
      const flipY = from.startY > from.endY;
      shape.startX = (flipX ? Math.max : Math.min)(anchor.x, x);
      shape.endX = (flipX ? Math.min : Math.max)(anchor.x, x);
      shape.startY = (flipY ? Math.max : Math.min)(anchor.y, y);
      shape.endY = (flipY ? Math.min : Math.max)(anchor.y, y);
    }
    this.ClearCanvas();
  }

  private drawSelection(shape: Shapes) {
    const pad = 6;
    const x = Math.min(shape.startX, shape.endX) - pad;
    const y = Math.min(shape.startY, shape.endY) - pad;
    const w = Math.abs(shape.endX - shape.startX) + pad * 2;
    const h = Math.abs(shape.endY - shape.startY) + pad * 2;

    this.ctx.save();
    this.ctx.strokeStyle = '#4f8cff';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 4]);
    if (shape.type !== 'line' && shape.type !== 'arrow') {
      this.ctx.strokeRect(x, y, w, h);
    }
    // the little squares you drag to resize
    this.ctx.setLineDash([]);
    this.ctx.fillStyle = '#4f8cff';
    for (const p of this.getHandles(shape)) {
      this.ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
    }
    this.ctx.restore();
  }
  private hitTest(shape: Shapes, x: number, y: number): boolean {
    const pad = 6; // extra click area so thin shapes are easy to grab

    if (shape.type === 'arrow' || shape.type === 'line') {
      return (
        this.distanceToSegment(
          x,
          y,
          shape.startX,
          shape.startY,
          shape.endX,
          shape.endY,
        ) <= pad
      );
    }

    // works even if the user dragged backwards
    const minX = Math.min(shape.startX, shape.endX);
    const maxX = Math.max(shape.startX, shape.endX);
    const minY = Math.min(shape.startY, shape.endY);
    const maxY = Math.max(shape.startY, shape.endY);

    return (
      x >= minX - pad && x <= maxX + pad && y >= minY - pad && y <= maxY + pad
    );
  }

  private pickShape(x: number, y: number): Shapes | null {
    for (let i = this.existingShapes.length - 1; i >= 0; i--) {
      if (this.hitTest(this.existingShapes[i], x, y))
        return this.existingShapes[i];
    }
    return null;
  }

  private distanceToSegment(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);

    // find the closest point on the line, clamped between the two ends
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  CreateCircle(width: number, height: number) {
    const radius = Math.sqrt(width * width + height * height);
    this.ctx.arc(this.startX, this.startY, radius, 0, Math.PI * 2);
  }
  CreateEllipse(width: number, height: number) {
    const radiusX = Math.abs(width / 2);
    const radiusY = Math.abs(height / 2);

    const centreX = this.startX + width / 2;
    const centreY = this.startY + height / 2;

    this.ctx.ellipse(centreX, centreY, radiusX, radiusY, 0, 0, Math.PI * 2);
  }
  CreateLine(offsetX: number, offsetY: number) {
    this.ctx.moveTo(this.startX, this.startY);
    this.ctx.lineTo(offsetX, offsetY);
  }
  // biggest radius that fits at corner b (neighbors are a and c)
  private maxCornerRadius(
    a: { x: number; y: number },
    b: { x: number; y: number },
    c: { x: number; y: number },
  ) {
    const v1x = a.x - b.x,
      v1y = a.y - b.y;
    const v2x = c.x - b.x,
      v2y = c.y - b.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 === 0 || l2 === 0) return 0;

    const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
    const angle = Math.acos(Math.max(-1, Math.min(1, cos)));

    // each edge is shared by two corners, so each can use at most half of it
    const maxTangent = Math.min(l1, l2) / 2;
    return maxTangent * Math.tan(angle / 2);
  }

  CreateTriangle(offsetX: number, offsetY: number) {
    const top = { x: (this.startX + offsetX) / 2, y: this.startY };
    const right = { x: offsetX, y: offsetY };
    const left = { x: this.startX, y: offsetY };

    const base = 12;
    const rTop = Math.min(base, this.maxCornerRadius(left, top, right));
    const rRight = Math.min(base, this.maxCornerRadius(top, right, left));
    const rLeft = Math.min(base, this.maxCornerRadius(right, left, top));

    const tooSmall = Math.min(rTop, rRight, rLeft) < 0.5;

    if (this.edgeType.current === 'round' && !tooSmall) {
      // start at the midpoint of the left edge so every corner gets rounded
      this.ctx.moveTo((top.x + left.x) / 2, (top.y + left.y) / 2);
      this.ctx.arcTo(top.x, top.y, right.x, right.y, rTop);
      this.ctx.arcTo(right.x, right.y, left.x, left.y, rRight);
      this.ctx.arcTo(left.x, left.y, top.x, top.y, rLeft);
    } else {
      this.ctx.moveTo(top.x, top.y);
      this.ctx.lineTo(left.x, left.y);
      this.ctx.lineTo(right.x, right.y);
    }
    this.ctx.closePath();
  }

  CreateDiamond(offsetX: number, offsetY: number) {
    const midX = (this.startX + offsetX) / 2;
    const midY = (this.startY + offsetY) / 2;

    const top = { x: midX, y: this.startY };
    const right = { x: offsetX, y: midY };
    const bottom = { x: midX, y: offsetY };
    const left = { x: this.startX, y: midY };

    if (this.edgeType.current === 'round') {
      // limit radius so tiny shapes don't break
      const w = Math.abs(offsetX - this.startX);
      const h = Math.abs(offsetY - this.startY);
      const radius = Math.min(12, w / 4, h / 4);

      // start at the midpoint of the top-left edge
      this.ctx.moveTo((left.x + top.x) / 2, (left.y + top.y) / 2);
      this.ctx.arcTo(top.x, top.y, right.x, right.y, radius);
      this.ctx.arcTo(right.x, right.y, bottom.x, bottom.y, radius);
      this.ctx.arcTo(bottom.x, bottom.y, left.x, left.y, radius);
      this.ctx.arcTo(left.x, left.y, top.x, top.y, radius);
    } else {
      this.ctx.moveTo(top.x, top.y);
      this.ctx.lineTo(right.x, right.y);
      this.ctx.lineTo(bottom.x, bottom.y);
      this.ctx.lineTo(left.x, left.y);
    }
    this.ctx.closePath();
  }

  CreateArrow(offsetX: number, offsetY: number) {
    const angle = Math.atan2(offsetY - this.startY, offsetX - this.startX);
    const length = Math.hypot(offsetX - this.startX, offsetY - this.startY);

    // head size, but never bigger than half the arrow while dragging
    const headLength = Math.min(16, length / 2);
    const headAngle = Math.PI / 6; // 30 degrees

    // the line
    this.ctx.moveTo(this.startX, this.startY);
    this.ctx.lineTo(offsetX, offsetY);

    // the head (two lines going back from the tip)
    this.ctx.moveTo(offsetX, offsetY);
    this.ctx.lineTo(
      offsetX - headLength * Math.cos(angle - headAngle),
      offsetY - headLength * Math.sin(angle - headAngle),
    );
    this.ctx.moveTo(offsetX, offsetY);
    this.ctx.lineTo(
      offsetX - headLength * Math.cos(angle + headAngle),
      offsetY - headLength * Math.sin(angle + headAngle),
    );

    // round or sharp ends, matching your edge style option
    if (this.edgeType.current === 'round') {
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
    } else {
      this.ctx.lineCap = 'butt';
      this.ctx.lineJoin = 'miter';
    }
  }

  BroadCastRectangle(width: number, height: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'rectangle',
      startX: this.startX,
      startY: this.startY,
      endX: this.startX + width,
      endY: this.startY + height,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);

    this.persistCreate(shape);
  }
  BroadCastEllipse(width: number, height: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'ellipse',
      startX: this.startX,
      startY: this.startY,
      endX: this.startX + width,
      endY: this.startY + height,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);
    this.persistCreate(shape);
  }
  BroadCastLine(offsetX: number, offsetY: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'line',
      startX: this.startX,
      startY: this.startY,
      endX: offsetX,
      endY: offsetY,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);
    this.persistCreate(shape);
  }
  BroadCastTriangle(offsetX: number, offsetY: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'triangle',
      startX: this.startX,
      startY: this.startY,
      endX: offsetX,
      endY: offsetY,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);
    this.persistCreate(shape);
  }

  BroadCastDiamond(offsetX: number, offsetY: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'diamond',
      startX: this.startX,
      startY: this.startY,
      endX: offsetX,
      endY: offsetY,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);
    this.persistCreate(shape);
  }

  BroadCastArrow(offsetX: number, offsetY: number) {
    const shape: Shapes = {
      id: crypto.randomUUID(),
      ...this.ownerMeta(),
      type: 'arrow',
      startX: this.startX,
      startY: this.startY,
      endX: offsetX,
      endY: offsetY,
      attributes: {
        style: this.strokeStyle.current,
        color: this.strokeColor.current,
        width: this.strokeWidth.current,
        edge: this.edgeType.current,
      },
    };
    this.existingShapes.push(shape);
    this.persistCreate(shape);
  }
  //functionalities

  undo() {
    this.selectedShape = null;
    const erased = this.eraseUndoStack.pop();
    if (erased) {
      this.existingShapes.push(...erased);
      this.shapeCount = this.existingShapes.length;
      this.eraseRedoStack.push(erased);
      for (const shape of erased) this.persistCreate(shape);
      this.ClearCanvas();
      return;
    }
    const popped = this.existingShapes.pop();
    if (!popped) return;
    this.history.push(popped);
    this.shapeCount = this.existingShapes.length;
    this.persistDelete(popped.id);
    this.ClearCanvas();
  }
  redo() {
    this.selectedShape = null;
    const erased = this.eraseRedoStack.pop();
    if (erased) {
      const erasedIds = new Set(erased.map((shape) => shape.id));
      this.existingShapes = this.existingShapes.filter((shape) => !erasedIds.has(shape.id));
      this.shapeCount = this.existingShapes.length;
      this.eraseUndoStack.push(erased);
      for (const shape of erased) this.persistDelete(shape.id);
      this.ClearCanvas();
      return;
    }
    const popped = this.history.pop();
    if (!popped) return;
    this.existingShapes.push(popped);
    this.shapeCount = this.existingShapes.length;
    this.persistCreate(popped);
    this.ClearCanvas();
  }

  getExistingShapeslen() {
    return this.shapeCount;
  }
}