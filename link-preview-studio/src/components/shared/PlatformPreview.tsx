import type { Platform, PlatformCardContent } from '../../app/types'

function PlatformPreview({
  card,
  platform,
}: {
  card: PlatformCardContent
  platform: Platform
}) {
  if (platform === 'x') {
    return (
      <div className="social-surface social-surface--x">
        <div className="x-shell">
          <div className="social-post-header">
            <div className="social-avatar">LP</div>
            <div className="social-author">
              <strong>Marketing QA Bot</strong>
              <span>@linkpreviewstudio</span>
            </div>
          </div>

          <p className="social-post-copy">
            Previewing how this URL would expand inside an X timeline post.
          </p>

          <div className="x-link-card">
            <PreviewImage className="preview-image--hero" image={card.image} label={card.label} />
            <div className="x-link-card__copy">
              <p className="platform-host">{card.hostname}</p>
              <h3>{card.title}</h3>
              <p className="platform-description">{card.description}</p>
              <p className="platform-url">{card.url}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (platform === 'slack') {
    return (
      <div className="social-surface social-surface--slack">
        <div className="slack-shell">
          <div className="slack-message">
            <div className="slack-avatar">M</div>

            <div className="slack-message__body">
              <div className="slack-author-row">
                <strong>Marketing Ops</strong>
                <span>#launch-room</span>
              </div>

              <p className="social-post-copy">
                Shared a link for final social preview review.
              </p>

              <div className="slack-unfurl">
                <div className="slack-unfurl__accent" style={{ backgroundColor: card.accent }} />

                <div className="slack-unfurl__copy">
                  <p className="platform-host">{card.hostname}</p>
                  <h3>{card.title}</h3>
                  <p className="platform-description">{card.description}</p>
                  <p className="platform-url">{card.url}</p>
                </div>

                <PreviewImage
                  className="preview-image--thumb"
                  image={card.image}
                  label={card.label}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="social-surface social-surface--linkedin">
      <div className="linkedin-shell">
        <div className="linkedin-header">
          <div className="social-avatar social-avatar--linkedin">in</div>
          <div className="social-author">
            <strong>Brand Team</strong>
            <span>Shared with your network</span>
          </div>
        </div>

        <p className="social-post-copy">
          This is how the URL attachment would look in a professional feed.
        </p>

        <div className="linkedin-card">
          <PreviewImage className="preview-image--hero" image={card.image} label={card.label} />
          <div className="linkedin-card__copy">
            <p className="platform-host">{card.hostname}</p>
            <h3>{card.title}</h3>
            <p className="platform-description">{card.description}</p>
            <p className="platform-url">{card.url}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function PreviewImage({
  className,
  image,
  label,
}: {
  className?: string
  image: string | null
  label: string
}) {
  const classes = ['preview-image', className, image ? '' : 'preview-image--empty']
    .filter(Boolean)
    .join(' ')

  return image ? (
    <div className={classes}>
      <img alt="" loading="lazy" referrerPolicy="no-referrer" src={image} />
    </div>
  ) : (
    <div className={classes}>
      <span>{label} preview image unavailable</span>
    </div>
  )
}

export default PlatformPreview
