'use client';

import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus } from 'lucide-react';
import PdfCard from './PdfCard';

function AddMoreCard({ onAddMore, onDrop, onDropRejected }) {
  const [isHovered, setIsHovered] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { 'application/pdf': ['.pdf'] },
    noClick: true,
  });

  const isActive = isDragActive || isHovered;

  return (
    <button
      {...getRootProps()}
      onClick={onAddMore}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="w-full rounded-xl border-2 border-dashed transition-all duration-150"
      style={{
        paddingTop: '141.4%',
        position: 'relative',
        borderColor: isActive ? 'var(--accent)' : 'var(--border)',
        background: isActive ? 'var(--accent-light)' : 'transparent',
        cursor: 'pointer',
      }}
    >
      <input {...getInputProps()} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
          style={{ background: isActive ? 'var(--accent)' : 'var(--bg-tertiary)' }}
        >
          <Plus size={18} strokeWidth={2} style={{ color: isActive ? 'white' : 'var(--text-secondary)' }} />
        </div>
        <span className="text-xs font-medium" style={{ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' }}>
          {isDragActive ? 'Drop here' : 'Add or drop'}
        </span>
      </div>
    </button>
  );
}

function SortableCard({ item, index, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <PdfCard file={item.file} index={index} onRemove={onRemove} />
    </div>
  );
}

export default function PdfGrid({ items, onReorder, onRemove, onAddMore, onDrop, onDropRejected }) {
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeItem = items.find((item) => item.id === activeId);
  const activeIndex = items.findIndex((item) => item.id === activeId);

  function handleDragStart({ active }) {
    setActiveId(active.id);
  }

  function handleDragEnd({ active, over }) {
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    onReorder(arrayMove(items, oldIndex, newIndex));
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
          {items.map((item, index) => (
            <SortableCard
              key={item.id}
              item={item}
              index={index}
              onRemove={() => onRemove(item.id)}
            />
          ))}
          {/* Always show the add-more card at the end of the grid */}
          <AddMoreCard onAddMore={onAddMore} onDrop={onDrop} onDropRejected={onDropRejected} />
        </div>
      </SortableContext>

      {/* Drag overlay — renders a floating copy of the card being dragged */}
      <DragOverlay adjustScale={false} dropAnimation={{ duration: 180, easing: 'ease' }}>
        {activeItem ? (
          <PdfCard
            file={activeItem.file}
            index={activeIndex}
            onRemove={() => {}}
            isDragOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
