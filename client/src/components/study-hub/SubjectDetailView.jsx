import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Layers,
  FolderOpen,
  ClipboardList,
  HelpCircle,
  FileCheck2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

const MATERIAL_TABS = [
  { id: 'overview', label: '1. Tổng quan', icon: BookOpen },
  { id: 'syllabus', label: '2. Đề cương', icon: FileText },
  { id: 'theory', label: '3. Lý thuyết', icon: Layers },
  { id: 'document', label: '4. Tài liệu', icon: FolderOpen },
  { id: 'exercise', label: '5. Bài tập', icon: ClipboardList },
  { id: 'review', label: '6. Ôn tập', icon: HelpCircle },
  { id: 'mock_exam', label: '7. Đề thi thử', icon: FileCheck2 },
];

/**
 * Chi tiết môn học trong Kho học tập (7 mục nội dung bắt buộc).
 * Phân biệt rõ mã môn/đề cương riêng của trường với môn học chuẩn hóa dùng chung.
 */
export function SubjectDetailView({
  detail,
  onBackToList,
  onSelectEquivalent,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [revealedAnswers, setRevealedAnswers] = useState({});

  if (!detail) return null;

  const {
    universitySubject,
    canonicalSubject,
    equivalents = [],
    materialsByType = {},
  } = detail;

  const currentItems = materialsByType[activeTab] || [];

  const toggleAnswer = (id) => {
    setRevealedAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBackToList}
          >
            <ArrowLeft size={15} />
            <span>Quay lại danh sách môn học</span>
          </button>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge variant="info" label={`Mã tại ${universitySubject.universityCode}: ${universitySubject.localCode}`} />
            {canonicalSubject && (
              <StatusBadge variant="implemented" label={`Chuẩn hóa: ${canonicalSubject.canonicalCode}`} />
            )}
            <StatusBadge variant="demo" label="Nội dung mẫu DEMO" />
          </div>
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>
          {universitySubject.localCode} — {universitySubject.localName}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
          {universitySubject.universityName} • {universitySubject.credits} tín chỉ • Học kỳ gợi ý: HK{universitySubject.semesterOrder}
        </p>

        <div className="notice-box" style={{ marginBottom: equivalents.length > 0 ? '14px' : 0 }}>
          <div>
            <strong>Tóm tắt đề cương riêng ({universitySubject.universityCode}):</strong>{' '}
            {universitySubject.syllabusSummary || 'Chưa có tóm tắt riêng.'}
          </div>
          {canonicalSubject && (
            <div style={{ marginTop: 6 }}>
              <strong>Liên kết môn học chuẩn hóa ({canonicalSubject.canonicalCode} — {canonicalSubject.name}):</strong>{' '}
              {canonicalSubject.description}
            </div>
          )}
        </div>

        {equivalents.length > 0 && (
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: '8px', color: 'var(--color-text-secondary)' }}>
              Môn học chuẩn hóa này cũng xuất hiện ở các trường khác (bấm để đối chiếu đề cương riêng):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {equivalents.map((eq) => (
                <button
                  key={eq.universitySubjectId}
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => onSelectEquivalent(eq.universitySubjectId)}
                >
                  {eq.universityCode}: {eq.localCode} ({eq.credits} TC)
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 7 tab nội dung môn học */}
      <div className="card">
        <div className="tabs-bar" style={{ marginBottom: '18px', width: '100%' }} role="tablist">
          {MATERIAL_TABS.map((tab) => {
            const Icon = tab.icon;
            const count = (materialsByType[tab.id] || []).length;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                <span style={{ fontSize: '0.75rem', opacity: 0.75 }}>({count})</span>
              </button>
            );
          })}
        </div>

        {currentItems.length === 0 ? (
          <div className="notice-box">
            Chưa có nội dung cho mục này ở bản DEMO hiện tại.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {currentItems.map((item) => {
              const isRevealed = Boolean(revealedAnswers[item.id]);
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-page)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <div>
                      {item.chapter && (
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 2 }}>
                          {item.chapter}
                        </div>
                      )}
                      <h3 style={{ margin: 0, fontSize: '0.98rem' }}>{item.title}</h3>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <StatusBadge
                        variant={item.scope === 'university_specific' ? 'info' : 'implemented'}
                        label={
                          item.scope === 'university_specific'
                            ? `Riêng của ${universitySubject.universityCode}`
                            : 'Chuẩn hóa dùng chung'
                        }
                      />
                      {item.isDemo && <StatusBadge variant="demo" label="DEMO" />}
                    </div>
                  </div>

                  <p style={{ margin: 0, whiteSpace: 'pre-line', fontSize: '0.9rem', color: 'var(--color-text-main)' }}>
                    {item.content}
                  </p>

                  {item.answerHint && (
                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleAnswer(item.id)}
                      >
                        {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{isRevealed ? 'Ẩn gợi ý đáp án' : 'Xem gợi ý đáp án'}</span>
                      </button>

                      {isRevealed && (
                        <div
                          className="notice-box"
                          style={{ marginTop: '8px', backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}
                        >
                          <strong>Gợi ý:</strong> {item.answerHint}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
