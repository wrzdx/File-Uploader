export function parsePath(path, shareLink) {
  const parsed = path.slice(1).split("/")
  const urls = []
  let acc = !shareLink ? "/folders" : "/share-folder/" + shareLink.token
  
  parsed.forEach((element) => {
    const decodedName = decodeURIComponent(element)
    acc += "/" + decodedName
    urls.push({
      url: acc,
      name: decodedName,
    })
  })

  return urls
}
export function formatDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date)
}

export function formatSize(size) {
  if (!size) {
    return "--"
  }
  if (size < 2 ** 10) {
    return size + " B"
  }
  size = Math.round(size / 2 ** 10)
  if (size < 2 ** 10) {
    return size + " KB"
  }
  size = Math.round(size / 2 ** 10)

  return size + " MB"
}
