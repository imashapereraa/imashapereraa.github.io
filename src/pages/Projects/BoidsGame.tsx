import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import DevBlogList from '../../components/blog/DevBlogList';
import { getPostsByProject } from '../../lib/blog';

const MatchaHighlight = styled.mark`
  background-color: #c0cfb2;
`;

const BackLink = styled(Link)`
  color: #465244;
  text-decoration: underline;
  text-decoration-color: #b0acba;
  text-underline-offset: 2px;
  font-size: 0.9rem;
  display: inline-block;
  margin-bottom: 1rem;

  &:hover {
    opacity: 0.6;
    color: #465244;
  }
`;

function BoidsGamePage() {
  const devLogs = getPostsByProject('boids');

  return (
    <Container fluid>
      <Row style={{ marginTop: '5%', marginBottom: '6%' }}>
        <Col md={{ span: 8, offset: 2 }}>
          <BackLink to="/projects">← Back to coding adventures</BackLink>
          <div style={{ textAlign: 'center' }}>
            <h3>2D Boids Simulation</h3>
            <div style={{
              position: 'relative',
              width: '100%',
              maxWidth: 900,
              margin: '0 auto',
              aspectRatio: '3/2',
              background: '#c0cfb2',
              borderRadius: '1em',
              overflow: 'hidden',
            }}>
              <iframe
                src="/2d-boids/2D Boids.html"
                style={{
                  border: 'none',
                  width: '100%',
                  height: '100%',
                  minHeight: 300,
                  borderRadius: '1em',
                  background: '#c0cfb2',
                  display: 'block',
                }}
                allowFullScreen
                title="2D Boids Godot Game"
              />
            </div>
            <p style={{ fontSize: '0.95em', marginTop: '1em' }}>
              If the game does not load, <a href="/2d-boids/2D Boids.html" target="_blank" rel="noopener noreferrer">open it in a new tab</a>.
            </p>
          </div>

          {devLogs.length > 0 && (
            <div style={{ marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid #d9e4cf' }}>
              <h5 style={{ marginBottom: '1rem' }}>
                <MatchaHighlight>Dev blog</MatchaHighlight>
              </h5>
              <DevBlogList
                posts={devLogs}
                showFilters={false}
                showProjectBadge={false}
              />
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export default BoidsGamePage;
