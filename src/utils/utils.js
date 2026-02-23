export function parsePath(path) {
    const parsed = path.slice(1).split("/")
    const urls = []
    let acc = "/"
    parsed.forEach((element) => {
        acc+=element + "/"
        urls.push({
            url: acc,
            name: element
        })
    })

    return urls
}