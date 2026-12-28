import { PropsWithChildren, useState } from "react";

import "./layer.css";
import { Button } from "../button/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUndo } from "@fortawesome/free-solid-svg-icons/faUndo";
import {
  faBars,
  faChevronDown,
  faChevronRight,
  faChevronUp,
  faCircle,
  faClone,
  faImage,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { useSortable } from "@dnd-kit/sortable";

type LayerProps = PropsWithChildren<{
  sortableId: string;
  index: number;
  name: string;
  size: number;
  remove: () => void;
  duplicate: () => void;
  reset: () => void;
  layerUp: () => void;
  layerDown: () => void;
  mode: "simple" | "image";
  colour: 'primary' | 'secondary' | 'white' | 'grey-1' | 'grey-2' | 'grey-3' | 'grey-4' | 'grey-5';
}>;

export const Layer = ({
  sortableId,
  index,
  children,
  name,
  remove,
  duplicate,
  reset,
  layerUp, 
  layerDown,
  colour,
  size,
  mode
}: LayerProps) => {
  const [closed, setClosed] = useState(true);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });

  return (
    <div
      className={`layer ${colour}`}
      ref={setNodeRef}
      style={{
        transform: transform
          ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
          : undefined,
        transition,
        zIndex: isDragging ? 1 : undefined,
      }}
    >
      <div className={closed ? 'layerBar closed' : 'layerBar'} onClick={() => setClosed(!closed)}>
        <button
          type="button"
          className="layerDragHandle"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${name || `layer ${index + 1}`}`}
          title="Drag to reorder"
          onClick={(event) => event.stopPropagation()}
        >
          <FontAwesomeIcon icon={faBars} />
        </button>
        <div className="layerType">
          {(mode === 'simple') && <FontAwesomeIcon icon={faCircle} />}
          {(mode === 'image') && <FontAwesomeIcon icon={faImage} />}
        </div>
        <h4>{name}</h4>
        <div className="controls" onClick={(event) => event.stopPropagation()}>
          {index > 0 && (
            <Button kind="transparent" onClick={layerUp} tooltip="Move up">
              <FontAwesomeIcon icon={faChevronUp} style={{ color: '#64748b' }} />
            </Button>
          )}
          {index < size && (
            <Button kind="transparent" onClick={layerDown} tooltip="Move down">
              <FontAwesomeIcon icon={faChevronDown} style={{ color: '#64748b' }} />
            </Button>
          )}

          <Button onClick={() => duplicate()} kind="transparent" tooltip="Duplicate">
            <FontAwesomeIcon icon={faClone} style={{ color: '#64748b' }} />
          </Button>
          <Button kind="transparent" onClick={() => reset()} tooltip={(mode === 'simple') ? "Reset to default simple layer" : "Reset to default image layer"}>
            <FontAwesomeIcon icon={faUndo} style={{ color: '#b91c1c' }} />
          </Button>
          <Button kind="transparent" onClick={() => remove()} tooltip="Remove">
            <FontAwesomeIcon icon={faTrash} style={{ color: '#b91c1c' }} />
          </Button>
        </div>
      </div>

      <div className={closed ? "layers closed" : "layers"}>{children}</div>
    </div>
  );
};
