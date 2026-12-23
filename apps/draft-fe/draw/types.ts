export type Tshape =
  | 'circle'
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'line'
  | 'arrow'
  | 'text'
  | 'pencil'
  | 'eraser'
  | null;

export type TStrokeStyle = 'Solid' | 'Dotted' | 'Dashed';
export type TEdgeType = 'round' | 'square';

export type ShapesAttributes = {
  width: number;
  style: TStrokeStyle;
  color: string;
  edge: string;
};

export type ShapeOwner = {
  createdBy?: string;
  createdByName?: string;
  createdByColor?: string;
};

export type Shapes = ShapeOwner &
  (
    | {
        id: string;
        type: 'rectangle';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'ellipse';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'line';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'arrow';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'triangle';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'diamond';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'pencil';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
    | {
        id: string;
        type: 'text';
        text: string;
        fontSize: number;
        fontFamily?: string;
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        attributes: ShapesAttributes;
      }
  );

export interface ApiRes {
  id: string;
  roomId: number;
  userId: string;
  data: string;
  createdAt: Date;
}
