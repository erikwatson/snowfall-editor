import {
  DEFAULT_IMAGE_LAYER,
  DEFAULT_SIMPLE_LAYER,
  DEFAULT_TRAIL,
  SimpleLayerConfig,
} from "@erikwatson/snowfall";
import { Types, isSimpleLayer } from "@erikwatson/snowfall";
import {
  faCircle,
  faImage,
  faTrash,
  faUndo,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "../../button/button";
import { Control } from "../../control/control";
import { ControlGroup } from "../../controlGroup/controlGroup";
import { Group } from "../../group/group";
import { Layer } from "../../layer/layer";
import { useDispatch } from "react-redux";
import { SnowflakeColour } from "./colour/colour";
import { SnowflakeDensity } from "./density/density";
import { SnowflakeMass } from "./mass/mass";
import { SnowflakeGravityAngle } from "./gravity-settings/angle/angle";
import { SnowflakeGravityStrength } from "./gravity-settings/strength/strength";
import { SnowflakeSwayFrequency } from "./sway-settings/frequency/frequency";
import { SnowflakeSwayAmplitude } from "./sway-settings/amplitude/amplitude";
import { SnowflakeWindAngle } from "./wind-settings/angle/angle";
import { SnowflakeWindStrength } from "./wind-settings/strength/strength";
import { SnowflakeGustActive } from "./gust-settings/active";
import { SnowflakeGustChangeChange } from "./gust-settings/change-chance";
import { SnowflakeGustAdditionalStrength } from "./gust-settings/additional-strength";
import { SnowflakeGustInDelay } from "./gust-settings/in-delay";
import { SnowflakeGustInDuration } from "./gust-settings/in-duration";
import { SnowflakeGustOutDelay } from "./gust-settings/out-delay";
import { SnowflakeGustOutDuration } from "./gust-settings/out-duration";
import { Text } from "../../text/text";
import { ChangeEvent, useState } from "react";
import { nanoid } from "@reduxjs/toolkit";
import {
  Announcements,
  CollisionDetection,
  DndContext,
  DragEndEvent,
  KeyboardCoordinateGetter,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import "./layer-settings.css";
import {
  addLayer,
  duplicateLayer,
  removeLayer,
  resetLayer,
  resetLayers,
  resetUserConfig,
  setUserConfig,
  setLayers,
  setLayerRotation,
  setLayerImage,
  setTrail,
  setLayerScroll
} from "../../../features/config/config.slice";
// import {} from '../../../features/config/'
import { PRESET_SNOW } from "../../../presets/snow";
import {
  PresetVariation,
  resetEditorSettings,
  setEditorSettings,
} from "../../../features/editor-settings/editor-settings.slice";
import { PRESET_LAVA } from "../../../presets/lava";
import { PRESET_FALLOUT } from "../../../presets/fallout";
import { PRESET_SPACE } from "../../../presets/space";
import { CheckBox } from "../../checkbox/checkbox";
import { ImageLayerConfig } from "@erikwatson/snowfall";
import { SnowflakeSize } from "./size/size";
import { SnowflakeOpacity } from "./opacity/opacity";

type LayerSettingsProps = {
  layers: Types.ConfigLayer[];
  advancedSettings: boolean;
  preset?: PresetVariation;
};

function layerName(layer: Types.ConfigLayer, index: number) {
  return layer.mode === "simple"
    ? `Simple layer ${index + 1}`
    : `Image layer ${index + 1}`;
}

function createRow(layer: Types.ConfigLayer, index: number) {
  return { id: nanoid(), mode: layer.mode, title: layerName(layer, index) };
}

const detectLayer: CollisionDetection = (args) => {
  if (args.pointerCoordinates) return pointerWithin(args);

  // Match the leading edge of the keyboard move. An expanded layer's
  // center can be several rows away from the intended destination.
  const { collisionRect, active, droppableRects } = args;
  const start = droppableRects.get(active.id);
  const down = start && collisionRect.top > start.top;
  return pointerWithin({
    ...args,
    pointerCoordinates: {
      x: collisionRect.left + 1,
      y: down ? collisionRect.bottom - 1 : collisionRect.top + 1,
    },
  });
};

export const LayerSettings = ({
  layers,
  advancedSettings,
  preset,
}: LayerSettingsProps) => {
  const dispatch = useDispatch();

  // Keep sortable IDs and titles out of the exported snowfall config.
  const [rows, setRows] = useState(() => layers.map(createRow));
  const indexOf = (id: UniqueIdentifier) => rows.findIndex((row) => row.id === id);

  // Step through the list by index even when neighboring rows differ in height.
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, { active, context }) => {
    if (event.code !== "ArrowUp" && event.code !== "ArrowDown") return;
    event.preventDefault();

    const { over, collisionRect, droppableRects } = context;
    const current = indexOf(over?.id ?? active);
    const next = current + (event.code === "ArrowDown" ? 1 : -1);
    if (!rows[next] || !collisionRect) return;

    const target = droppableRects.get(rows[next].id);
    if (!target) return;
    return {
      x: target.left,
      y: next > indexOf(active) ? target.bottom - collisionRect.height : target.top,
    };
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      scrollBehavior: "auto",
    }),
  );

  // A preset can replace layers on startup. Appending a layer should keep
  // the existing rows, including their custom names and expanded state.
  if (
    rows.length !== layers.length ||
    rows.some((row, i) => row.mode !== layers[i].mode)
  ) {
    setRows(layers.map((layer, i) =>
      rows[i]?.mode === layer.mode ? rows[i] : createRow(layer, i),
    ));
    return null;
  }

  function rename(index: number, title: string) {
    setRows(rows.toSpliced(index, 1, { ...rows[index], title }));
  }

  function move(from: number, to: number) {
    if (from === to || !rows[from] || !rows[to]) return;

    setRows(arrayMove(rows, from, to));
    dispatch(setLayers(arrayMove(layers, from, to)));
  }

  const position = (id: UniqueIdentifier) => `position ${indexOf(id) + 1} of ${rows.length}`;

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up layer at ${position(active.id)}.`,
    onDragOver: ({ over }) => over ? `Moving to ${position(over.id)}.` : "Outside the list.",
    onDragEnd: ({ over }) => over ? `Dropped at ${position(over.id)}.` : "Move cancelled.",
    onDragCancel: () => "Move cancelled.",
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over) move(indexOf(active.id), indexOf(over.id));
  }

  return (
    <>
      <div className="layers-header">
        <h2>Layer settings</h2>

        <div>
          <Button
            kind="normal_fat"
            tooltip="New simple layer"
            onClick={() => dispatch(addLayer(DEFAULT_SIMPLE_LAYER))}
          >
            New <FontAwesomeIcon icon={faCircle} />
          </Button>

          <Button
            kind="normal_fat"
            tooltip="New image layer"
            onClick={() => dispatch(addLayer(DEFAULT_IMAGE_LAYER))}
          >
            New <FontAwesomeIcon icon={faImage} />
          </Button>

          <Button
            tooltip="Reset to preset"
            kind="error"
            onClick={() => {
              const value =
                preset === "snow"
                  ? PRESET_SNOW
                  : preset === "lava"
                    ? PRESET_LAVA
                    : preset === "space"
                      ? PRESET_SPACE
                      : preset === "fallout"
                        ? PRESET_FALLOUT
                        : null;

              if (value) {
                dispatch(setUserConfig(value.userConfig));
                dispatch(setEditorSettings(value.editorConfig));
              } else {
                dispatch(resetUserConfig());
                dispatch(resetEditorSettings());
              }

              setRows([]);
            }}
          >
            <FontAwesomeIcon icon={faUndo} />
          </Button>

          <Button
            tooltip="Remove all layers"
            kind="error"
            onClick={() => {
              dispatch(resetLayers());
            }}
          >
            <FontAwesomeIcon icon={faTrash} />
          </Button>
        </div>
      </div>

      {layers.length === 0 && (
        <div className="empty-layers">
          <p>No layers yet.</p>
          <p>Add one to get started!</p>
        </div>
      )}

      <DndContext
        accessibility={{ announcements }}
        sensors={sensors}
        collisionDetection={detectLayer}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={rows} strategy={verticalListSortingStrategy}>
          {layers.map((layer, index) => (
            <Layer
              key={rows[index].id}
              sortableId={rows[index].id}
              colour="grey-2"
              index={index}
              size={layers.length - 1}
              name={rows[index].title}
              mode={layer.mode}
              remove={() => {
                setRows(rows.toSpliced(index, 1));
                dispatch(removeLayer(index));
              }}
              duplicate={() => dispatch(duplicateLayer(index))}
              reset={() => {
                dispatch(resetLayer(index));
                rename(index, layerName(layer, index));
              }}
              layerUp={() => move(index, index - 1)}
              layerDown={() => move(index, index + 1)}
            >
              <ControlGroup>
                <Control
                  name="Title"
                  onChange={(event) => rename(index, event.target.value)}
                  reset={() => rename(index, layerName(layer, index))}
                  value={rows[index].title}
                >
                  <Text />
                </Control>
              </ControlGroup>

              <Group name="Snow" colour="secondary">
                {isSimpleLayer(layer) && (
                  <SnowflakeColour layer={layer} index={index} />
                )}
                {!isSimpleLayer(layer) && (
                  <>
                    <Control
                      name="Image"
                      tooltip="Upload an image file"
                      reset={() => {}}
                      value={layer.image}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const input = event.target as HTMLInputElement;
                        const file = input.files?.[0]; // Access files safely
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            const base64String = reader.result as string; // Base64 encoded image
                            dispatch(
                              setLayerImage({ index, image: base64String }),
                            );
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    >
                      <input type="file" accept="image/*"></input>
                    </Control>
                  </>
                )}
                <SnowflakeDensity layer={layer} index={index} />
                {isSimpleLayer(layer) && (
                  <Control
                    name="Trail"
                    tooltip="Draw a small motion trail behind the snowflakes?"
                    reset={() => {
                      dispatch(setTrail({index, trail: DEFAULT_TRAIL}))
                    }}
                    value={(layer as SimpleLayerConfig).trail}
                    onChange={(event) => {
                      dispatch(
                        setTrail({
                          index,
                          trail: event.target.checked,
                        }),
                      );
                    }}
                  >
                    <CheckBox />
                  </Control>
                )}
                <SnowflakeMass layer={layer} index={index} />
                <SnowflakeSize layer={layer} index={index} />
                <SnowflakeOpacity layer={layer} index={index} />
              </Group>

              <Group name="Motion" colour="secondary">
                {!isSimpleLayer(layer) && (
                  <Control
                    name="Rotate"
                    tooltip="Should the snowflakes rotate or not?"
                    reset={() => {
                      //
                    }}
                    value={(layer as ImageLayerConfig).rotate}
                    onChange={(event) => {
                      dispatch(
                        setLayerRotation({
                          index,
                          rotate: event.target.checked,
                        }),
                      );
                    }}
                  >
                    <CheckBox />
                  </Control>
                )}

                 <Control
                    name="Scroll"
                    tooltip="Should the snowflakes scroll with the page or not?"
                    reset={() => {
                      //
                    }}
                    value={(layer).scroll}
                    onChange={(event) => {
                      dispatch(
                        setLayerScroll({
                          index,
                          scroll: event.target.checked,
                        }),
                      );
                    }}
                  >
                    <CheckBox />
                  </Control>

                {advancedSettings && (
                  <Group name="Gravity" colour="grey-2">
                    <ControlGroup>
                      <SnowflakeGravityAngle layer={layer} index={index} />
                      <SnowflakeGravityStrength layer={layer} index={index} />
                    </ControlGroup>
                  </Group>
                )}

                {advancedSettings && (
                  <Group name="Sway" colour="grey-2">
                    <ControlGroup>
                      <SnowflakeSwayAmplitude layer={layer} index={index} />
                      <SnowflakeSwayFrequency layer={layer} index={index} />
                    </ControlGroup>
                  </Group>
                )}

                <Group name="Wind" colour="grey-2">
                  <ControlGroup>
                    {advancedSettings && (
                      <SnowflakeWindAngle layer={layer} index={index} />
                    )}
                    <SnowflakeWindStrength layer={layer} index={index} />
                  </ControlGroup>
                  <Group name="Gusts" colour="secondary">
                    <ControlGroup>
                      <SnowflakeGustActive layer={layer} index={index} />
                      {layer.wind.gusts.active && (
                        <SnowflakeGustChangeChange
                          layer={layer}
                          index={index}
                        />
                      )}
                    </ControlGroup>

                    {layer.wind.gusts.active && advancedSettings && (
                      <>
                        <Group name="In" colour="grey-2">
                          <SnowflakeGustAdditionalStrength
                            layer={layer}
                            index={index}
                          />
                          <SnowflakeGustInDelay layer={layer} index={index} />
                          <SnowflakeGustInDuration
                            layer={layer}
                            index={index}
                          />
                        </Group>

                        <Group name="Out" colour="grey-2">
                          <SnowflakeGustOutDelay layer={layer} index={index} />
                          <SnowflakeGustOutDuration
                            layer={layer}
                            index={index}
                          />
                        </Group>
                      </>
                    )}
                  </Group>
                </Group>
              </Group>
            </Layer>
          ))}
        </SortableContext>
      </DndContext>
    </>
  );
};
