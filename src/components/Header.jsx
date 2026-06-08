import React from 'react'
import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <span className={styles.logo}>FD</span>
      <div className={styles.hint}>
        <span className={styles.key}>F</span> Add &nbsp;
        <span className={styles.key}>I</span> In &nbsp;
        <span className={styles.key}>O</span> Out &nbsp;
        <span className={styles.key}>R</span> Reset &nbsp;
        <span className={styles.key}>D</span> Delete
      </div>
    </header>
  )
}
