import React, { useState, useRef } from 'react';
import { TriangleData, Criterion, ExerciseType } from '../types';
import { getVisibleSideIndices, getVisibleAngleIndices } from '../utils/geometry';

interface TriangleProps {
  data: TriangleData;
  label: string;
  updateData: (id: string, updates: Partial<TriangleData>) => void;
  isSelected: boolean;
  onSelect: () => void;
  criterion: Criterion;
  exerciseType: ExerciseType;
  isRatioMode?: boolean;
  isDrawingMode?: boolean;
  isProjectionMode?: boolean;
  isDarkMode?: boolean;
  onSideClick?: (value: number, index: number) => void;
  completedSideKeys?: string[];
  selectedSide?: { triangleId: string; index: number } | null;
  zoom?: number;
}

interface VertexGeometry {
  index: number;
  p: { x: number; y: number };
  pPrev: { x: number; y: number };
  pNext: { x: number; y: number };
  angle1: number;
  angle2: number;
  diff: number;
  bisectorAngle: number;
  len1: number;
  len2: number;
  distToCenter: number;
  arcRadius: number;
  lx: number;
  ly: number;
  inTx: number;
  inTy: number;
  outTx: number;
  outTy: number;
  inDist: number;
}

const Triangle: React.FC<TriangleProps> = ({
  data,
  label,
  updateData,
  isSelected,
  onSelect,
  criterion,
  exerciseType,
  isRatioMode = false,
  isDrawingMode = false,
  isProjectionMode = false,
  isDarkMode = false,
  onSideClick,
  completedSideKeys = [],
  selectedSide = null,
  zoom = 1,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rotateStateRef = useRef<{
    cx: number;
    cy: number;
    startPointerAngle: number;
    startRotation: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [lastPointerPos, setLastPointerPos] = useState({ x: 0, y: 0 });

  const visibleSides = getVisibleSideIndices(exerciseType, criterion);
  const visibleAngles = getVisibleAngleIndices(exerciseType, criterion);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    setLastPointerPos({ x: e.clientX, y: e.clientY });
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = (e.clientX - lastPointerPos.x) / zoom;
    const dy = (e.clientY - lastPointerPos.y) / zoom;
    updateData(data.id, {
      position: { x: data.position.x + dx, y: data.position.y + dy },
    });
    setLastPointerPos({ x: e.clientX, y: e.clientY });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    if ((e.currentTarget as Element).hasPointerCapture?.(e.pointerId)) {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    }
  };

  const handleRotatePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    onSelect();
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startPointerAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    rotateStateRef.current = {
      cx,
      cy,
      startPointerAngle,
      startRotation: data.rotation,
    };
    setIsRotating(true);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handleRotatePointerMove = (e: React.PointerEvent) => {
    if (!isRotating || !rotateStateRef.current) return;
    e.stopPropagation();
    const { cx, cy, startPointerAngle, startRotation } = rotateStateRef.current;
    const currentAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const deltaDeg = ((currentAngle - startPointerAngle) * 180) / Math.PI;
    let nextRot = (((startRotation + deltaDeg) % 360) + 360) % 360;
    const nearest45 = Math.round(nextRot / 45) * 45;
    if (Math.abs(nextRot - nearest45) <= 3) {
      nextRot = nearest45 % 360;
    } else {
      nextRot = Math.round(nextRot);
    }
    updateData(data.id, { rotation: nextRot });
  };

  const endRotate = (e: React.PointerEvent) => {
    if (!isRotating) return;
    e.stopPropagation();
    setIsRotating(false);
    rotateStateRef.current = null;
    if ((e.currentTarget as Element).hasPointerCapture?.(e.pointerId)) {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    }
  };

  const pointsString = data.basePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const mirrorScale = data.isReflected ? -1 : 1;
  const labelCorrection = `scale(${mirrorScale}, 1) rotate(${-data.rotation})`;

  const isTriA = data.id === 't1';

  // High-contrast projector-calibrated colors (default light mode + dark option)
  const strokeColor = isDarkMode
    ? isTriA
      ? '#38bdf8'
      : '#fb923c'
    : isTriA
    ? '#0369a1'
    : '#c2410c';
  const fillTint = isDarkMode
    ? isTriA
      ? '#0ea5e9'
      : '#f97316'
    : isTriA
    ? '#0284c7'
    : '#ea580c';
  const sideTextColor = isDarkMode
    ? '#f8fafc'
    : isTriA
    ? '#0c4a6e'
    : '#7c2d12';
  const calloutBg = isDarkMode ? '#0b1224' : '#ffffff';
  const badgeBg = isDarkMode ? 'rgba(11, 18, 36, 0.85)' : 'rgba(255, 255, 255, 0.9)';
  const badgeTextColor = isDarkMode ? (isTriA ? '#e0f2fe' : '#ffedd5') : strokeColor;

  // Violet angle markings pop brilliantly on light projector backgrounds; gold on dark
  const angleStroke = isDarkMode ? '#fbbf24' : '#6d28d9';
  const angleFill = isDarkMode ? '#fbbf24' : '#8b5cf6';
  const angleTextColor = isDarkMode ? '#fef08a' : '#4c1d95';
  const angleBg = isDarkMode ? '#0f172a' : '#f5f3ff';

  // Compact, crisp callout dimensions so numbers never overpower the triangle
  const sideFontSize = isProjectionMode ? 13 : 12;
  const sideRectW = isProjectionMode ? 48 : 44;
  const sideRectH = isProjectionMode ? 26 : 24;

  const angleFontSize = isProjectionMode ? 11.5 : 10.5;
  const angleRectW = isProjectionMode ? 40 : 35;
  const angleRectH = isProjectionMode ? 22 : 19;

  // Precompute all vertex metrics for smart non-overlapping angle placement
  const vertices: VertexGeometry[] = data.basePoints.map((p, i) => {
    const pPrev = data.basePoints[(i + 2) % 3];
    const pNext = data.basePoints[(i + 1) % 3];

    const v1 = { x: pNext.x - p.x, y: pNext.y - p.y };
    const v2 = { x: pPrev.x - p.x, y: pPrev.y - p.y };
    const len1 = Math.hypot(v1.x, v1.y);
    const len2 = Math.hypot(v2.x, v2.y);
    const distToCenter = Math.hypot(p.x, p.y);

    const angle1 = Math.atan2(v1.y, v1.x);
    const angle2 = Math.atan2(v2.y, v2.x);

    let diff = angle2 - angle1;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    const bisectorAngle = angle1 + diff / 2;
    const arcRadius = Math.max(12, Math.min(isProjectionMode ? 23 : 20, len1 * 0.28, len2 * 0.28));

    // Side midpoint pushed slightly outward along perpendicular normal
    const midX = (pNext.x + pPrev.x) / 2;
    const midY = (pNext.y + pPrev.y) / 2;
    const dxS = pPrev.x - pNext.x;
    const dyS = pPrev.y - pNext.y;
    let nx = -dyS;
    let ny = dxS;
    const nLen = Math.hypot(nx, ny) || 1;
    nx /= nLen;
    ny /= nLen;
    if (nx * midX + ny * midY < 0) {
      nx = -nx;
      ny = -ny;
    }
    const sideOffset = isProjectionMode ? 24 : 21;
    const lx = midX + nx * sideOffset;
    const ly = midY + ny * sideOffset;

    // Candidate inside angle position (clamped proportional to vertex space)
    const inDist = Math.min(
      distToCenter * 0.56,
      Math.max(arcRadius + 13, Math.min(len1, len2) * 0.34)
    );
    const inTx = p.x + Math.cos(bisectorAngle) * inDist;
    const inTy = p.y + Math.sin(bisectorAngle) * inDist;

    // Candidate outside angle position (guaranteed radially separated from centroid & other vertices)
    const outDist = isProjectionMode ? 24 : 21;
    const outTx = p.x - Math.cos(bisectorAngle) * outDist;
    const outTy = p.y - Math.sin(bisectorAngle) * outDist;

    return {
      index: i,
      p,
      pPrev,
      pNext,
      angle1,
      angle2,
      diff,
      bisectorAngle,
      len1,
      len2,
      distToCenter,
      arcRadius,
      lx,
      ly,
      inTx,
      inTy,
      outTx,
      outTy,
      inDist,
    };
  });

  // Determine whether visible angle labels should sit outside to prevent ANY overlap
  const visibleAngleVerts = visibleAngles.map((idx) => vertices[idx]);
  let placeAnglesOutside = false;

  if (visibleAngleVerts.length > 0) {
    // Check if any vertex is too cramped inside
    for (const v of visibleAngleVerts) {
      if (
        Math.min(v.len1, v.len2) < 92 ||
        v.distToCenter < 56 ||
        Math.hypot(v.inTx, v.inTy) < (isProjectionMode ? 24 : 20)
      ) {
        placeAnglesOutside = true;
        break;
      }
    }

    // Check pairwise distance between any two visible inside angle labels
    if (!placeAnglesOutside && visibleAngleVerts.length >= 2) {
      const minSeparationX = angleRectW + 10;
      const minSeparationY = angleRectH + 10;
      for (let a = 0; a < visibleAngleVerts.length; a++) {
        for (let b = a + 1; b < visibleAngleVerts.length; b++) {
          const va = visibleAngleVerts[a];
          const vb = visibleAngleVerts[b];
          const dx = Math.abs(va.inTx - vb.inTx);
          const dy = Math.abs(va.inTy - vb.inTy);
          if (dx < minSeparationX && dy < minSeparationY) {
            placeAnglesOutside = true;
            break;
          }
        }
        if (placeAnglesOutside) break;
      }
    }
  }

  // Attach Word-style rotation handle to the top-most local vertex so it never jumps mid-drag
  const rotateVertex = vertices.reduce(
    (best, cur) => (cur.p.y < best.p.y ? cur : best),
    vertices[0]
  );
  const outAngle = rotateVertex.bisectorAngle + Math.PI;
  const hasOutsideAngleOnHandle =
    placeAnglesOutside && visibleAngles.includes(rotateVertex.index);
  const stemLength = hasOutsideAngleOnHandle
    ? isProjectionMode
      ? 64
      : 56
    : isProjectionMode
    ? 44
    : 38;
  const handleR = isProjectionMode ? 15 : 13;
  const handleX = rotateVertex.p.x + Math.cos(outAngle) * stemLength;
  const handleY = rotateVertex.p.y + Math.sin(outAngle) * stemLength;
  const readoutDist = stemLength + handleR + 22;
  const readoutX = rotateVertex.p.x + Math.cos(outAngle) * readoutDist;
  const readoutY = rotateVertex.p.y + Math.sin(outAngle) * readoutDist;
  const showRotateHandle = isSelected && !isRatioMode && !isDrawingMode;

  return (
    <div
      ref={wrapperRef}
      className="absolute triangle-layer"
      style={{
        width: '1px',
        height: '1px',
        left: '0px',
        top: '0px',
        transform: `translate(${data.position.x}px, ${data.position.y}px) rotate(${data.rotation}deg) scaleX(${mirrorScale})`,
        zIndex: isSelected ? 40 : 20,
        pointerEvents: 'none',
      }}
    >
      <svg
        width="800"
        height="800"
        viewBox="-400 -400 800 800"
        className="overflow-visible"
        style={{ pointerEvents: 'none', transform: 'translate(-400px, -400px)' }}
      >
        {/* Crisp dashed selection outline */}
        {isSelected && (
          <polygon
            points={pointsString}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeDasharray="6 5"
            strokeLinejoin="round"
            opacity="0.65"
            transform="scale(1.07)"
          />
        )}

        {/* Main interactive polygon */}
        <polygon
          points={pointsString}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          fill={fillTint}
          fillOpacity={isSelected ? 0.22 : 0.12}
          stroke={strokeColor}
          strokeWidth={isProjectionMode ? (isSelected ? '4.2' : '3.4') : isSelected ? '3.5' : '2.6'}
          style={{
            pointerEvents: 'all',
            transition: 'fill-opacity 150ms ease, stroke-width 150ms ease',
            strokeLinejoin: 'round',
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
        />

        {/* Upright centroid badge (A / B) */}
        <g transform={labelCorrection} className="pointer-events-none">
          <circle
            cx="0"
            cy="0"
            r={isProjectionMode ? '13' : '11'}
            fill={badgeBg}
            stroke={strokeColor}
            strokeWidth="1.5"
          />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="middle"
            fill={badgeTextColor}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: isProjectionMode ? '13.5px' : '12px',
              fontWeight: 700,
            }}
          >
            {label}
          </text>
        </g>

        {/* Vertices, adaptive angle arcs/labels, and side callouts */}
        {vertices.map((v) => {
          const i = v.index;
          const showSide = visibleSides.includes(i);
          const showAngle = visibleAngles.includes(i);
          const isCompleted = completedSideKeys.includes(`${data.id}-${i}`);
          const isThisSelected =
            selectedSide?.triangleId === data.id && selectedSide?.index === i;
          const isPartnerHint =
            isRatioMode &&
            selectedSide !== null &&
            selectedSide.triangleId !== data.id &&
            !isCompleted;

          const formattedSide = Number(data.sideLabels[i]).toString();

          const angleLabelX = placeAnglesOutside ? v.outTx : v.inTx;
          const angleLabelY = placeAnglesOutside ? v.outTy : v.inTy;

          return (
            <g key={i}>
              {/* Vertex anchor dot */}
              <circle
                cx={v.p.x}
                cy={v.p.y}
                r={isProjectionMode ? '4.8' : isSelected ? '4.2' : '3.6'}
                fill={calloutBg}
                stroke={strokeColor}
                strokeWidth="2.2"
                className="pointer-events-none"
              />

              {/* Angle arc + compact non-overlapping callout */}
              {showAngle && (
                <g className="pointer-events-none">
                  <path
                    d={`
                      M ${v.p.x + Math.cos(v.angle1) * v.arcRadius} ${v.p.y + Math.sin(v.angle1) * v.arcRadius}
                      A ${v.arcRadius} ${v.arcRadius} 0 0 ${v.diff > 0 ? 1 : 0} ${v.p.x + Math.cos(v.angle2) * v.arcRadius} ${v.p.y + Math.sin(v.angle2) * v.arcRadius}
                      L ${v.p.x} ${v.p.y} Z
                    `}
                    fill={angleFill}
                    fillOpacity={isDarkMode ? 0.28 : 0.22}
                    stroke={angleStroke}
                    strokeWidth="1.9"
                  />

                  {placeAnglesOutside && (
                    <line
                      x1={v.p.x}
                      y1={v.p.y}
                      x2={angleLabelX}
                      y2={angleLabelY}
                      stroke={angleStroke}
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                      opacity="0.7"
                    />
                  )}

                  <g transform={`translate(${angleLabelX}, ${angleLabelY})`}>
                    <g transform={labelCorrection}>
                      <rect
                        x={-angleRectW / 2}
                        y={-angleRectH / 2}
                        width={angleRectW}
                        height={angleRectH}
                        rx="5"
                        fill={angleBg}
                        stroke={angleStroke}
                        strokeWidth="1.5"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={angleTextColor}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: `${angleFontSize}px`,
                          fontWeight: 700,
                        }}
                      >
                        {data.angleLabels[i]}°
                      </text>
                    </g>
                  </g>
                </g>
              )}

              {/* Side measurement drafting callout */}
              {showSide && (
                <g
                  transform={`translate(${v.lx}, ${v.ly})`}
                  style={{
                    pointerEvents: 'all',
                    cursor: isRatioMode ? 'pointer' : 'grab',
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (isRatioMode && onSideClick) {
                      onSideClick(data.sideLabels[i], i);
                    } else {
                      handlePointerDown(e);
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!isRatioMode) handlePointerMove(e);
                  }}
                  onPointerUp={(e) => {
                    if (!isRatioMode) endDrag(e);
                  }}
                >
                  <g transform={labelCorrection}>
                    <rect
                      x={isCompleted ? -(sideRectW + 10) / 2 : -sideRectW / 2}
                      y={-sideRectH / 2}
                      width={isCompleted ? sideRectW + 10 : sideRectW}
                      height={sideRectH}
                      rx="6"
                      fill={
                        isCompleted
                          ? '#047857'
                          : isThisSelected
                          ? '#d97706'
                          : calloutBg
                      }
                      stroke={
                        isCompleted
                          ? '#047857'
                          : isThisSelected
                          ? '#b45309'
                          : isPartnerHint
                          ? '#059669'
                          : strokeColor
                      }
                      strokeWidth={isThisSelected || isPartnerHint ? '2.4' : '1.9'}
                      strokeDasharray={isPartnerHint && !isThisSelected ? '4 2' : undefined}
                      style={{
                        transition: 'fill 150ms ease, stroke 150ms ease',
                      }}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={isCompleted || isThisSelected ? '#ffffff' : sideTextColor}
                      className="select-none pointer-events-none"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: `${sideFontSize}px`,
                        fontWeight: 700,
                      }}
                    >
                      {isCompleted ? `✓ ${formattedSide}` : formattedSide}
                    </text>
                  </g>
                </g>
              )}
            </g>
          );
        })}

        {/* Word-style curved rotation handle anchored to a vertex */}
        {showRotateHandle && (
          <g>
            <line
              x1={rotateVertex.p.x}
              y1={rotateVertex.p.y}
              x2={handleX}
              y2={handleY}
              stroke={strokeColor}
              strokeWidth="1.8"
              strokeDasharray="4 3"
              opacity={isRotating ? 0.95 : 0.7}
              className="pointer-events-none"
            />

            <g
              transform={`translate(${handleX}, ${handleY})`}
              style={{
                pointerEvents: 'all',
                cursor: isRotating ? 'grabbing' : 'grab',
                touchAction: 'none',
              }}
              onPointerDown={handleRotatePointerDown}
              onPointerMove={handleRotatePointerMove}
              onPointerUp={endRotate}
              onPointerCancel={endRotate}
            >
              {/* Generous invisible hit area for touch/stylus on tablets and boards */}
              <circle r={handleR + 9} fill="transparent" />

              {/* Outer ring when active */}
              {isRotating && (
                <circle
                  r={handleR + 4}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2"
                  opacity="0.35"
                />
              )}

              <circle
                r={handleR}
                fill={isRotating ? strokeColor : calloutBg}
                stroke={strokeColor}
                strokeWidth="2"
              />

              {/* Curved rotation arrow glyph kept upright */}
              <g transform={`${labelCorrection} scale(0.56) translate(-12, -12)`} className="pointer-events-none">
                <path
                  d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"
                  fill="none"
                  stroke={isRotating ? '#ffffff' : strokeColor}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 3v5h-5"
                  fill="none"
                  stroke={isRotating ? '#ffffff' : strokeColor}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* Live angle readout badge while dragging the rotate handle */}
            {isRotating && (
              <g
                transform={`translate(${readoutX}, ${readoutY})`}
                className="pointer-events-none"
              >
                <g transform={labelCorrection}>
                  <rect
                    x="-22"
                    y="-12"
                    width="44"
                    height="24"
                    rx="6"
                    fill={isDarkMode ? '#0f172a' : '#0f172a'}
                    stroke={strokeColor}
                    strokeWidth="1.5"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#ffffff"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                    }}
                  >
                    {Math.round(data.rotation)}°
                  </text>
                </g>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

export default Triangle;
