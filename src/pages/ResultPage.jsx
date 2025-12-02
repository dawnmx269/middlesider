import { useRef, useEffect, useMemo } from "react"
import html2canvas from "html2canvas"
import middlesiderImg from "../assets/middlesider.png"
import insiderImg from "../assets/insider.png"
import outsiderImg from "../assets/outsider.png"
import { saveTestResult, updateStatisticsCounter } from "../firebase.js"

// 결과 타입 계산
const getMainType = (score) => {
  const entries = [
    ["insider", score.insider],
    ["outsider", score.outsider],
    ["middlesider", score.middlesider]
  ]

  entries.sort((a, b) => b[1] - a[1])

  const maxValue = entries[0][1]
  const tied = entries.filter(([, value]) => value === maxValue)

  // 동점일 경우 middlesider 우선
  if (tied.length > 1) {
    const middlesiderEntry = tied.find(([type]) => type === "middlesider")
    if (middlesiderEntry) {
      return "middlesider"
    }
  }

  return entries[0][0]
}

const RESULT_CONTENT = {
  middlesider: {
    badge: "미들-사이더",
    title: "당신은 미들사이더!",
    topText: "자기만의 황금의 중용을 지키는 당신,\n아주 멋진 미들사이더이군요!",
    bottomText: "브랜드 Middl-Sider와 함께\n당신 안의 애매함을 마주해보는건 어떠세요?",
    image: middlesiderImg
  },
  insider: {
    badge: "인-사이더",
    title: "당신은 인사이더!",
    topText: "항상 유행의 선두자이신 당신,\n멋진 인사이더이시군요!",
    bottomText: "가끔은 벗어나고 싶은 생각이 들지는 않으신가요? Middle-Sider에서 나의 숨겨진 나의 애매함을 발견해보세요!",
    image: insiderImg
  },
  outsider: {
    badge: "아웃-사이더",
    title: "당신은 아웃사이더!",
    topText: "규격에서 벗어나 나만의 길을 가는 당신,\n멋진 아웃사이더이시군요!",
    bottomText: "항상 동떨어져 있어 외로울때면 은근슬쩍 선안으로 발을 걸쳐보세요. Middle-Sider는 그런 당신을 응원할거랍니다!",
    image: outsiderImg
  }
}

// 점수 형태 체크
const isValidScore = (score) => {
  if (!score) return false
  return (
    typeof score.insider === "number" &&
    typeof score.outsider === "number" &&
    typeof score.middlesider === "number"
  )
}

const ResultPage = ({ score, onRestart, onGoToData }) => {
  const captureRef = useRef(null)
  const buttonsRef = useRef(null)
  const savedRef = useRef(false) // Firebase에 두 번 저장되는 것 방지

  // props 점수가 있으면 그걸 쓰고 없으면 localStorage에서 복원
  const effectiveScore = useMemo(() => {
    if (isValidScore(score)) return score

    try {
      const stored = localStorage.getItem("middlesider_result")
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed && parsed.score && isValidScore(parsed.score)) {
          return parsed.score
        }
      }
    } catch (e) {
      console.error("localStorage에서 결과 복원 실패:", e)
    }

    return score
  }, [score])

  // 유효한 점수가 없으면 다시 시작 유도
  if (!isValidScore(effectiveScore)) {
    return (
      <div className="result-page">
        <div className="result-inner">
          <p className="result-top-text">
            결과 정보를 찾을 수 없어요  
            다시 테스트를 진행해 주세요
          </p>
          <div className="result-buttons">
            <button className="result-primary-button" onClick={onRestart}>
              처음으로 돌아가기
            </button>
          </div>
        </div>
      </div>
    )
  }

  const type = getMainType(effectiveScore)
  const content = RESULT_CONTENT[type]
  
  // 디버깅: 이미지 경로 확인 및 html2canvas 확인
  useEffect(() => {
    console.log('🔍 디버깅 정보:')
    console.log('Result type:', type)
    console.log('Image path:', content.image)
    console.log('Image type:', typeof content.image)
    console.log('html2canvas:', typeof html2canvas)
    console.log('captureRef.current:', captureRef.current)
    console.log('All images:', {
      middlesider: middlesiderImg,
      insider: insiderImg,
      outsider: outsiderImg
    })
  }, [type, content])

  // Firebase 저장 + 통계 카운터 + localStorage 기록
  useEffect(() => {
    // 새로고침으로 들어온 경우에는 score가 비어있고 effectiveScore만 있는 상태
    // 이때는 누적 저장을 다시 하지 않음
    if (!isValidScore(score) || !isValidScore(effectiveScore)) return

    if (savedRef.current) return
    savedRef.current = true

    const saveAndCount = async () => {
      // 마지막 결과를 localStorage에 기록
      const resultData = {
        score: effectiveScore,
        type,
        savedAt: new Date().toISOString()
      }
      try {
        localStorage.setItem("middlesider_result", JSON.stringify(resultData))
      } catch (e) {
        console.error("localStorage 저장 실패:", e)
      }

      // 중앙 통계 카운터 증가
      try {
        const countResult = await updateStatisticsCounter(type)
        console.log("통계 카운터 업데이트:", countResult)
      } catch (error) {
        console.error("통계 카운터 업데이트 실패:", error)
      }

      // 개별 결과 문서 저장 (다이어그램 점 찍는 용도)
      try {
        const result = await saveTestResult(effectiveScore, type)
        console.log("개별 결과 저장:", result)
      } catch (error) {
        console.error("개별 결과 저장 실패:", error)
      }
    }

    saveAndCount()
  }, [score, effectiveScore, type])

  const handleShare = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    console.log("🔵 결과 공유하기 버튼 클릭됨")
    
    // html2canvas가 로드되었는지 확인
    if (typeof html2canvas === 'undefined') {
      console.error("❌ html2canvas가 로드되지 않았습니다.")
      alert("이미지 저장 기능을 사용할 수 없습니다. 페이지를 새로고침해주세요.")
      return
    }

    // captureRef는 result-inner를 가리킴 (카드 전체)
    if (!captureRef.current) {
      console.error("❌ 캡처할 영역을 찾을 수 없습니다.")
      alert("결과 영역을 찾을 수 없습니다.")
      return
    }

    // 버튼을 임시로 숨김
    const originalButtonsDisplay = buttonsRef.current?.style.display
    if (buttonsRef.current) {
      buttonsRef.current.style.display = 'none'
    }

    console.log("📸 이미지 캡처 시작...", captureRef.current)

    try {
      // 이미지가 완전히 로드될 때까지 대기
      const images = captureRef.current.querySelectorAll('img')
      await Promise.all(
        Array.from(images).map(img => {
          if (img.complete) return Promise.resolve()
          return new Promise((resolve) => {
            img.onload = resolve
            img.onerror = resolve
            setTimeout(resolve, 3000)
          })
        })
      )

      // 약간의 딜레이를 주어 DOM이 안정화되도록 함
      await new Promise(resolve => setTimeout(resolve, 100))

      const canvas = await html2canvas(captureRef.current, {
        backgroundColor: "#f2f2f2",
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: false
      })

      console.log("✅ 캔버스 생성 완료:", canvas.width, "x", canvas.height)

      // 이미지를 Data URL로 변환
      const dataUrl = canvas.toDataURL("image/png", 1.0)
      console.log("✅ Data URL 생성 완료, 길이:", dataUrl.length)

      // 다운로드 링크 생성
      const link = document.createElement("a")
      link.download = `middlesider-result-${type}.png`
      link.href = dataUrl
      link.style.display = "none"
      
      document.body.appendChild(link)
      console.log("🔗 링크 클릭 시도...")
      link.click()
      
      // 정리
      setTimeout(() => {
        document.body.removeChild(link)
        console.log("✅ 이미지 다운로드 완료!")
      }, 100)
      
      // 클립보드에 텍스트 복사
      try {
        const shareText = `나는 ${content.badge} 타입으로 나왔어요. 당신은 어디에 속할까요?`
        const textToCopy = `${shareText}\n${window.location.href}`
        await navigator.clipboard.writeText(textToCopy)
        console.log("✅ 결과 텍스트가 클립보드에 복사되었어요")
      } catch (error) {
        console.warn("⚠️ 클립보드 복사 실패:", error)
      }

    } catch (error) {
      console.error("❌ 이미지 저장 실패:", error)
      alert(`이미지 저장 중 오류가 발생했습니다: ${error.message || error}`)
    } finally {
      // 버튼 다시 표시
      if (buttonsRef.current) {
        buttonsRef.current.style.display = originalButtonsDisplay || ''
      }
    }
  }

  return (
    <div className="result-page">
      <div ref={captureRef} className="result-inner">
        <div className="result-capture-area">
          <span className="result-badge">{content.badge}</span>

          <h1 className="result-title">{content.title}</h1>

          <p className="result-top-text">
            {content.topText.split("\n").map((line, idx) => (
              <span key={idx}>
                {line}
                {idx < content.topText.split("\n").length - 1 && <br />}
              </span>
            ))}
          </p>

          {content.image ? (
            <img
              src={content.image}
              alt={content.badge}
              className="result-illustration"
              style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
              onError={(e) => {
                console.error(`❌ 이미지 로드 실패: ${type}`)
                console.error('이미지 경로:', content.image)
                console.error('이미지 타입:', typeof content.image)
                e.target.style.border = "2px solid red"
                e.target.style.background = "#fee"
              }}
              onLoad={(e) => {
                console.log(`✅ 이미지 로드 성공: ${type}`)
                console.log('이미지 경로:', e.target.src)
                console.log('이미지 크기:', e.target.naturalWidth, 'x', e.target.naturalHeight)
              }}
            />
          ) : (
            <div
              className="result-illustration"
              style={{ border: "2px dashed #ccc", padding: "20px", color: "#999" }}
            >
              이미지를 불러올 수 없습니다 (image is null)
            </div>
          )}

          <p className="result-bottom-text">
            {content.bottomText.split("\n").map((line, idx) => (
              <span key={idx}>
                {line}
                {idx < content.bottomText.split("\n").length - 1 && <br />}
              </span>
            ))}
          </p>
        </div>

        {/* 버튼 영역: 이미지 저장 시 임시로 숨김 */}
        <div ref={buttonsRef} className="result-buttons">
          <button 
            className={`result-primary-button ${type === 'middlesider' ? 'result-primary-button-gradient' : ''}`} 
            onClick={onGoToData}
          >
            나는 어디쯤에 속해 있을까? <span className="button-arrow">›</span>
          </button>
          <button 
            className="result-secondary-button" 
            onClick={(e) => {
              console.log("🟢 버튼 클릭 이벤트 발생!")
              handleShare(e)
            }}
            type="button"
          >
            결과 공유하기
          </button>
        </div>
      </div>
    </div>
  )
}

export default ResultPage
