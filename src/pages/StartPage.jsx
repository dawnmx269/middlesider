import logoGif from '../assets/logo.gif'

const StartPage = ({ onStart }) => {

  return (
    <div className="start-page">
      <div className="start-card">

        <img src={logoGif} alt="middle-sider" className="start-logo-img" />

        <h2 className="start-title">나는 어디에 속할까?</h2>

        <p className="start-subtitle">
          나는 미들사이더일까?<br />
          혹은 인사이더, 아웃사이더일까?
        </p>

        <div className="start-info-box">
          <div className="info-row">
            <span className="info-icon">⏱</span>
            <span className="info-text">소요시간: 약 2분</span>
          </div>
          <div className="info-row">
            <span className="info-icon">📝</span>
            <span className="info-text">총 12개의 질문</span>
          </div>
        </div>


        <button className="start-button" onClick={onStart}>
          테스트 시작하기 <span className="button-arrow">›</span>
        </button>

      </div>
    </div>
  )
}

export default StartPage
