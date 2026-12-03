const { spawn } = require('child_process')

module.exports = async function run(command, args, opts = {}) {
  let job
  try {
    job = spawn(command, args, opts)
  } catch (err) {
    throw notRun(command, err)
  }

  const err = []

  job.stderr.on('data', (data) => err.push(data))

  return new Promise((resolve, reject) => {
    // A command that can't be found is only reported as an error on Node, as
    // Bare throws from spawn() instead.
    job.on('error', (err) => reject(notRun(command, err)))

    job.on('close', (code) => {
      if (code === null || code !== 0) {
        return reject(
          new Error(`Command '${command} ${args.join(' ')}' failed`, {
            cause: Buffer.concat(err).toString().trim()
          })
        )
      }

      resolve()
    })
  })
}

function notRun(command, err) {
  return new Error(`Command '${command}' could not be run`, { cause: err })
}
