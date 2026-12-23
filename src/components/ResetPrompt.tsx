import { GameModalPortal } from './GameModalPortal';
import { Insignia } from './Insignia';

export function ResetPrompt({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <GameModalPortal isOpen zIndex={10000} onClose={onCancel} ariaLabel="게임 데이터 초기화">
      <div className="modal-content reset-prompt">
        <Insignia name="warning" />
        <h2>모험 기록을 지울까요?</h2>
        <p>이 기기에 저장된 영웅, 장비, 펫과 진행 기록이 모두 사라집니다. 초기화 후에는 복구할 수 없습니다.</p>
        <div>
          <button data-initial-focus className="btn-game btn-game-wood" onClick={onCancel}>취소</button>
          <button className="btn-game btn-game-ruby" onClick={onConfirm}>모두 초기화</button>
        </div>
      </div>
    </GameModalPortal>
  );
}
