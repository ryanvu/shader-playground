import './App.css'
import Gallery from './components/Gallery'
import MouseTrailFBO from './components/MouseTrailFBO'

function App() {

  const content = () => {
    return
    <div className="relative z-10 p-8 h-screen w-screen flex flex-col justify-center items-center pointer-events-none">
      <h1 className="text-[10vh] font-bold text-white mb-4 pointer-events-auto">
        FBO Shader
      </h1>
    </div>
  }

  return (
    <div className="main relative w-screen h-screen">
      {/* Canvas background - fixed position */}
      <MouseTrailFBO className="absolute inset-0 z-0" />
      {/* <Gallery className="absolute inset-0 z-0" /> */}

      {/* Your page content on top */}
    </div>
  )
}

export default App
