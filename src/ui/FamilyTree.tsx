import { TREE, type TreeNode } from '../content/people'

/** Grandparents, both sides of the family, siblings. In exercises only the relation is shown. */
export function FamilyTree({ focus, onPick }: { focus?: TreeNode; onPick?: (n: TreeNode) => void }) {
  const quiz = !onPick
  const node = (n: TreeNode) => {
    const text = (
      <>
        {!quiz && <span lang="vi" className="vi">{n.vi}</span>}
        <small>{n.label}</small>
      </>
    )
    const key = `${n.side}${n.vi}`
    const cls = `person ${n === focus ? 'focus' : ''}`
    return quiz ? <div key={key} className={cls}>{text}</div> : <button key={key} type="button" className={cls} aria-pressed={n === focus} onClick={() => onPick(n)}>{text}</button>
  }
  const row = (r: number, side: TreeNode['side']) => TREE.filter((n) => n.row === r && n.side === side).map(node)
  return (
    <div className={`tree ${quiz ? 'quiz' : ''}`}>
      <div className="couple">{row(0, 'own')}</div>
      <div className="sides">
        <div>
          <h3>Father's side</h3>
          {row(1, 'father')}
        </div>
        <div>
          <h3>Mother's side</h3>
          {row(1, 'mother')}
        </div>
      </div>
      <div className="couple">
        {row(2, 'own')}
        <div className="person you">You</div>
      </div>
    </div>
  )
}
