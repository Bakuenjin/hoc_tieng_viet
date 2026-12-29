import { useState } from 'react'
import { WORDS, wordVoice } from '../content/index'
import { TREE, type TreeNode } from '../content/people'
import { play } from '../lib/audio'
import { Back, Note, Title } from './kit'

/** Without `onPick`, only the relations are shown: that is the exercise. */
export function FamilyTree({ focus, onPick }: { focus?: TreeNode; onPick?: (n: TreeNode) => void }) {
  const node = (n: TreeNode) => {
    const cls = `person ${n === focus ? 'hot' : ''}`
    const body = (
      <>
        <span className="head" lang="vi">
          {onPick ? n.vi : n === focus ? '?' : '\u00a0'}
        </span>
        <span className="small">{n.label.replace('brother or sister', 'sibling')}</span>
      </>
    )
    const key = `${n.side}${n.vi}`
    return onPick ? (
      <button key={key} type="button" className={cls} aria-pressed={n === focus} onClick={() => onPick(n)}>
        {body}
      </button>
    ) : (
      <span key={key} className={cls}>
        {body}
      </span>
    )
  }
  const group = (row: number, side: TreeNode['side']) => TREE.filter((n) => n.row === row && n.side === side).map(node)
  return (
    <div className="g1">
      <div className="tree">
        {group(0, 'own')}
        <svg className="branches" viewBox="0 0 312 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M72 0V24H240V0M72 24V46M240 24V46" />
        </svg>
        <span className="small pencil side">Father's side</span>
        <span className="small pencil side">Mother's side</span>
        <div>{group(1, 'father')}</div>
        <div>{group(1, 'mother')}</div>
      </div>
      <div className="siblings g1">
        {group(2, 'own')}
        <span className="person you">
          <span className="head">You</span>
          <span className="small">in between</span>
        </span>
      </div>
    </div>
  )
}

export function FamilyPage() {
  const [node, setNode] = useState<TreeNode>()
  return (
    <>
      <Back href="#/look">Look up</Back>
      <Title sub="Tap a person.">Family</Title>
      <FamilyTree
        focus={node}
        onPick={(n) => {
          setNode(n)
          void play(n.vi, wordVoice(WORDS.get(n.vi)!))
        }}
      />
      {node ? (
        <Note turn={-1.2}>
          You call this person{' '}
          <b lang="vi" className="vi">
            {node.vi}
          </b>
          .
          <br />
          Talking to them, you are{' '}
          <b lang="vi" className="vi">
            {node.self}
          </b>
          .
        </Note>
      ) : (
        <p className="text g1">Your partner's family counts like your own: you take your partner's position.</p>
      )}
      <p className="text g1">
        The wife of a <b lang="vi">chú</b> is <b lang="vi">thím</b>, the wife of a <b lang="vi">cậu</b> is <b lang="vi">mợ</b>.
      </p>
    </>
  )
}
