import React, { useEffect } from 'react'
import { StopCircle,Mic } from 'react-bootstrap-icons';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

function MicInputButton({setPrompt,handleclick,setIslistening,setText}) {
    const {
        transcript,
        listening,
        resetTranscript,
        browserSupportsSpeechRecognition
      } = useSpeechRecognition();

useEffect(() =>{
  if(listening){
  setText(transcript);}
},[transcript])
if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
}


const handlestop =() =>{
  SpeechRecognition.stopListening();
  setIslistening(false);
  resetTranscript();
  handleclick(transcript); 
}
const listentome = () =>{
  SpeechRecognition.startListening({continuous:true})
  setIslistening(true);
  };
  return (
    <div className='d-flex align-items-center'>
    {listening ?
    (<button className='btn fs-icon-button-2 rounded-5' onClick={() =>handlestop()}>
      <StopCircle className="bi bi-stop-circle mb-2"></StopCircle></button>) :
      (<button className='btn fs-icon-button-2 rounded-5 ' onClick={listentome}>
        <Mic className="bi bi-mic mb-2"></Mic></button>) 
      }
      </div>
  )
}

export default MicInputButton;