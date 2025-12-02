import { useState, useEffect } from "react"
import { subscribeToTestResults, subscribeToTypeStatistics } from "../firebase.js"
import CircleDiagram from "../components/CircleDiagram.jsx"

const TYPE_COLORS = {
  in: "#8b5cf6",
  middle: "#5b6dff",
  out: "#4b5563"
}

const DataPage = ({ onBack }) => {
  const [results, setResults] = useState([]) // 개별 결과 (점 찍기 용)
  const [statistics, setStatistics] = useState({
    total: 0,
    middle: 0,
    in: 0,
    out: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    console.log("🟢 DataPage useEffect 시작 - 구독 설정 중...")

    let unsubscribeStats
    let unsubscribeResults

    // 중앙 통계 카운터 구독
    unsubscribeStats = subscribeToTypeStatistics((newStats) => {
      console.log("📊 통계 업데이트:", newStats)

      const middle = newStats.middlesider || newStats.middle || 0
      const inside = newStats.insider || newStats.in || 0
      const outside = newStats.outsider || newStats.out || 0
      const total = middle + inside + outside

      setStatistics({
        total,
        middle,
        in: inside,
        out: outside
      })

      setLoading(false)
    })

    // 개별 점들(dots)을 찍기 위한 개별 결과 구독 (실시간 업데이트)
    console.log("🟢 subscribeToTestResults 호출 직전")
    unsubscribeResults = subscribeToTestResults((newResults) => {
      console.log("🔄 [실시간 업데이트] DataPage 콜백 실행됨!")
      console.log(`📍 [실시간 업데이트] 개별 결과 업데이트: ${newResults.length}개 (이전: ${results.length}개)`)
      
      if (newResults.length > 0) {
        console.log("📍 [실시간 업데이트] 첫 번째 결과:", {
          id: newResults[0].id,
          type: newResults[0].type,
          score: newResults[0].score
        })
      }
      
      if (newResults.length > results.length) {
        console.log(`✨ [실시간 업데이트] 새로운 결과 ${newResults.length - results.length}개 추가됨!`)
      }
      
      // 실시간으로 결과 업데이트
      setResults(newResults)
    })
    
    console.log("🟢 subscribeToTestResults 호출 완료, unsubscribe:", unsubscribeResults)

    // 타임아웃: 5초 후에도 응답이 없으면 로딩 해제
    const timeout = setTimeout(() => {
      setLoading(false)
    }, 5000)

    return () => {
      clearTimeout(timeout)
      if (unsubscribeStats) unsubscribeStats()
      if (unsubscribeResults) unsubscribeResults()
    }
  }, [])

  // 통계 계산 (퍼센트)
  const getPercentage = (count) => {
    if (statistics.total === 0) return 0
    return Math.round((count / statistics.total) * 100)
  }

  // 로딩 상태 처리
  if (loading) {
    return (
      <div className="data-page">
        <div className="data-loading">
          <div className="loading-spinner"></div>
          <p>데이터를 불러오는 중입니다</p>
          <button className="data-back-button" onClick={onBack}>
            ← 돌아가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="data-page">
      <button className="data-back-button" onClick={onBack}>
        ← 돌아가기
      </button>
      <div className="data-inner">
        <header className="data-header">
          <h1 className="data-title">사람들은 저마다의 자리에 머물러 있어요.</h1>
          <p className="data-subtitle">
            누군가는 중심에서, 누군가는 바깥에서,<br />
            그리고 많은 이들은 그 둘 사이의 어딘가에서요.
          </p>
        </header>

        <section className="data-diagram-section">
          <div className="data-diagram-frame">
            <CircleDiagram results={results} />
          </div>
        </section>

        <div className="zone-labels">
          <div className="zone-label">In-Sider</div>
          <div className="zone-label">Middle-Sider</div>
          <div className="zone-label">Out-Sider</div>
        </div>
      </div>
    </div>
  )
}

export default DataPage
