import React from 'react';
import { ArrowUpCircleFill } from 'react-bootstrap-icons';
function ApiCallButton({handleClick,loading,prompt}) {

  return (
    <div className='d-flex align-items-center'>
      <ArrowUpCircleFill className="bi bi-arrow-up fs-icon-button" onClick={() =>{handleClick(prompt)}} style={{pointerEvents:'cursor',}}>

      </ArrowUpCircleFill>
      </div> 
  )   
}

export default ApiCallButton; 