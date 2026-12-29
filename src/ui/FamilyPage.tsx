import { useState } from 'react'
import { WORDS, wordVoice } from '../content/index'
import { TREE, type TreeNode } from '../content/people'
import { play } from '../lib/audio'
import { FamilyTree } from './FamilyTree'
import { Sound, Vi } from './Vi'

export function FamilyPage() {
  const [node, setNode] = useState<TreeNode>(TREE[0])
  const pick = (n: TreeNode) => {
    setNode(n)
    void play(n.vi, wordVoice(WORDS.get(n.vi)!))
  }
  return (
    <div className="page">
      <h1>Family</h1>
      <p>Tap a person to see what you call them and what you call yourself.</p>
      <div className="address" aria-live="polite">
        <div>
          <small>You call them</small>
          <p className="big"><Vi tones>{node.vi}</Vi></p>
          <Sound text={node.vi} voice={wordVoice(WORDS.get(node.vi)!)} />
        </div>
        <div>
          <small>You are</small>
          <p className="big"><Vi tones>{node.self}</Vi></p>
          <Sound text={node.self} voice={wordVoice(WORDS.get(node.self)!)} />
        </div>
      </div>
      <FamilyTree focus={node} onPick={pick} />
      <p className="hint">Your partner's family counts like your own: you take your partner's position. The wife of a <b lang="vi">chú</b> is <b lang="vi">thím</b>, the wife of a <b lang="vi">cậu</b> is <b lang="vi">mợ</b>.</p>
    </div>
  )
}
